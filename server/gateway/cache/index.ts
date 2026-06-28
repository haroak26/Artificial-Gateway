import { db } from "../../db";
import { and, eq, lt, gte, sql } from "drizzle-orm";
import { semanticCache } from "@shared/schema";
import { embedText } from "./embedding";
import { createHash } from "crypto";

export interface CacheGetParams {
  workspaceId: string;
  model: string;
  messages: Array<{ role: string; content: string }>;
  systemPrompt?: string;
  threshold?: number;
}

export interface CacheGetResult {
  hit: boolean;
  response?: Record<string, unknown>;
  tokensSaved?: number;
  similarity?: number;
}

export interface CacheSetParams {
  workspaceId: string;
  model: string;
  messages: Array<{ role: string; content: string }>;
  systemPrompt?: string;
  responseBody: Record<string, unknown>;
  promptTokens: number;
  completionTokens: number;
  ttlSeconds?: number;
}

const DEFAULT_THRESHOLD = 0.95;
const DEFAULT_TTL_SECONDS = 86400;

function extractCacheText(messages: Array<{ role: string; content: string }>, systemPrompt?: string): string {
  const parts: string[] = [];

  if (systemPrompt) {
    parts.push(`system: ${systemPrompt}`);
  }

  const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
  if (lastUserMsg) {
    parts.push(`user: ${lastUserMsg.content}`);
  }

  return parts.join("\n");
}

function computeInputHash(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function computeSystemHash(systemPrompt?: string): string {
  return systemPrompt ? createHash("sha256").update(systemPrompt).digest("hex") : "";
}

function normalizeResponseBody(body: Record<string, unknown>): Record<string, unknown> {
  return {
    id: body.id,
    object: body.object || "chat.completion",
    created: body.created || Math.floor(Date.now() / 1000),
    model: body.model,
    choices: body.choices,
    usage: body.usage,
  };
}

export async function cacheGet(params: CacheGetParams): Promise<CacheGetResult> {
  const { workspaceId, model, messages, systemPrompt, threshold } = params;
  const similarityThreshold = threshold ?? DEFAULT_THRESHOLD;

  const cacheText = extractCacheText(messages, systemPrompt);
  const inputHash = computeInputHash(cacheText);
  const systemHash = computeSystemHash(systemPrompt);

  const now = new Date();

  const exactMatch = await db
    .select()
    .from(semanticCache)
    .where(
      and(
        eq(semanticCache.workspaceId, workspaceId),
        eq(semanticCache.model, model),
        eq(semanticCache.inputHash, inputHash),
        eq(semanticCache.systemHash, systemHash),
        gte(semanticCache.expiresAt, now),
      ),
    )
    .limit(1);

  if (exactMatch.length > 0) {
    const entry = exactMatch[0];
    await db
      .update(semanticCache)
      .set({ hitCount: sql`${semanticCache.hitCount} + 1`, lastAccessedAt: now })
      .where(eq(semanticCache.id, entry.id));

    return {
      hit: true,
      response: entry.responseBody as Record<string, unknown>,
      tokensSaved: entry.promptTokens + entry.completionTokens,
      similarity: 1.0,
    };
  }

  try {
    const embedding = await embedText(cacheText);
    const embeddingJson = JSON.stringify(embedding);

    const nearest = await db.execute<{
      id: string;
      response_body: Record<string, unknown>;
      prompt_tokens: number;
      completion_tokens: number;
      similarity: number;
    }>(
      sql`
        SELECT
          id,
          response_body,
          prompt_tokens,
          completion_tokens,
          1 - (embedding <=> ${embeddingJson}::vector) AS similarity
        FROM semantic_cache
        WHERE
          workspace_id = ${workspaceId}
          AND model = ${model}
          AND system_hash = ${systemHash}
          AND expires_at > ${now}
        ORDER BY embedding <=> ${embeddingJson}::vector
        LIMIT 1
      `,
    );

    const row = nearest.rows?.[0];
    if (row && Number(row.similarity) >= similarityThreshold) {
      const similarity = Number(row.similarity);

      await db
        .update(semanticCache)
        .set({ hitCount: sql`${semanticCache.hitCount} + 1`, lastAccessedAt: now })
        .where(eq(semanticCache.id, row.id));

      return {
        hit: true,
        response: row.response_body as Record<string, unknown>,
        tokensSaved: Number(row.prompt_tokens) + Number(row.completion_tokens),
        similarity,
      };
    }
  } catch (err) {
    console.error("[cache] semantic lookup error:", err);
  }

  return { hit: false };
}

export async function cacheSet(params: CacheSetParams): Promise<void> {
  const { workspaceId, model, messages, systemPrompt, responseBody, promptTokens, completionTokens, ttlSeconds } = params;

  const cacheText = extractCacheText(messages, systemPrompt);
  const inputHash = computeInputHash(cacheText);
  const systemHash = computeSystemHash(systemPrompt);

  const now = new Date();
  const expiresAt = new Date(now.getTime() + (ttlSeconds ?? DEFAULT_TTL_SECONDS) * 1000);

  try {
    const embedding = await embedText(cacheText);

    await db.insert(semanticCache).values({
      workspaceId,
      embedding: embedding as any,
      inputHash,
      systemHash,
      model,
      responseBody: normalizeResponseBody(responseBody) as any,
      promptTokens,
      completionTokens,
      expiresAt,
      hitCount: 1,
    });
  } catch (err) {
    console.error("[cache] store error:", err);
  }
}

export async function cacheDelete(workspaceId: string, model?: string): Promise<void> {
  const conditions = [eq(semanticCache.workspaceId, workspaceId)];
  if (model) {
    conditions.push(eq(semanticCache.model, model));
  }
  await db.delete(semanticCache).where(and(...conditions));
}

export async function cacheStats(workspaceId: string): Promise<{
  totalEntries: number;
  totalHits: number;
  totalTokensSaved: number;
  entriesByModel: Array<{ model: string; entries: number; hits: number }>;
  hitRate: number;
}> {
  const now = new Date();

  const [countResult] = await db
    .select({
      total: sql<number>`count(*)::int`,
      totalHits: sql<number>`coalesce(sum(${semanticCache.hitCount}), 0)::int`,
    })
    .from(semanticCache)
    .where(and(eq(semanticCache.workspaceId, workspaceId), gte(semanticCache.expiresAt, now)));

  const byModel = await db
    .select({
      model: semanticCache.model,
      entries: sql<number>`count(*)::int`,
      hits: sql<number>`coalesce(sum(${semanticCache.hitCount}), 0)::int`,
    })
    .from(semanticCache)
    .where(and(eq(semanticCache.workspaceId, workspaceId), gte(semanticCache.expiresAt, now)))
    .groupBy(semanticCache.model)
    .orderBy(sql`count(*) desc`);

  const totalEntries = Number(countResult?.total ?? 0);
  const totalHits = Number(countResult?.totalHits ?? 0);

  return {
    totalEntries,
    totalHits,
    totalTokensSaved: 0,
    entriesByModel: byModel.map((r) => ({
      model: r.model,
      entries: Number(r.entries),
      hits: Number(r.hits),
    })),
    hitRate: totalEntries > 0 ? totalHits / totalEntries : 0,
  };
}
