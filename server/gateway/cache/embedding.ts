import { db } from "../../db";
import { eq } from "drizzle-orm";
import { providers } from "@shared/schema";

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_TIMEOUT_MS = 5_000;

let embeddingConfig: { baseUrl: string; apiKey: string } | null = null;
let configLoaded = false;

async function loadEmbeddingConfig(): Promise<{ baseUrl: string; apiKey: string } | null> {
  if (configLoaded) return embeddingConfig;

  const envUrl = process.env.CACHE_EMBEDDING_BASE_URL;
  const envKey = process.env.CACHE_EMBEDDING_API_KEY;
  if (envUrl && envKey) {
    embeddingConfig = { baseUrl: envUrl.replace(/\/+$/, ""), apiKey: envKey };
    configLoaded = true;
    return embeddingConfig;
  }

  try {
    const [row] = await db
      .select({ baseUrl: providers.baseUrl, apiKey: providers.apiKey })
      .from(providers)
      .where(eq(providers.name, "openai"))
      .limit(1);
    if (row) {
      embeddingConfig = { baseUrl: row.baseUrl.replace(/\/+$/, ""), apiKey: row.apiKey };
    }
  } catch {
    embeddingConfig = null;
  }

  configLoaded = true;
  return embeddingConfig;
}

export function resetEmbeddingConfig(): void {
  configLoaded = false;
  embeddingConfig = null;
}

const embeddingCache = new Map<string, { embedding: number[]; expiresAt: number }>();
const EMBEDDING_CACHE_TTL = 60_000;

export async function embedText(text: string): Promise<number[]> {
  const cached = embeddingCache.get(text);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.embedding;
  }

  const config = await loadEmbeddingConfig();
  if (!config) {
    throw new Error("No embedding provider configured. Set CACHE_EMBEDDING_BASE_URL and CACHE_EMBEDDING_API_KEY, or add an OpenAI provider.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EMBEDDING_TIMEOUT_MS);

  try {
    const response = await fetch(`${config.baseUrl}/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: EMBEDDING_MODEL,
        input: text,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw new Error(`Embedding API error: ${response.status} ${(errBody as any)?.error?.message || response.statusText}`);
    }

    const data = (await response.json()) as { data: Array<{ embedding: number[] }> };
    const embedding = data.data[0].embedding;

    embeddingCache.set(text, { embedding, expiresAt: Date.now() + EMBEDDING_CACHE_TTL });

    return embedding;
  } finally {
    clearTimeout(timer);
  }
}
