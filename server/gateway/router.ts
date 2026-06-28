import type { Response as ExpressResponse } from "express";
import * as health from "./health";
import { callOpenAI } from "./adapters/openai";
import { callAnthropic, normalizeAnthropicResponse } from "./adapters/anthropic";
import { storage } from "../storage";

type ApiFormat = "openai" | "anthropic";

type ProviderConfig = {
  providerId: number;
  baseUrl: string;
  apiKey: string;
  apiFormat: ApiFormat;
  modelName: string;
  pricingPrompt: number;
  pricingCompletion: number;
};

type RoutingAttempt = {
  providerId: number;
  latencyMs: number;
  status: number;
  outcome: "success" | "error" | "skipped";
};

interface ResolvedProvider extends ProviderConfig {}

const providerCache = new Map<string, { providers: ResolvedProvider[]; expiresAt: number }>();
const CACHE_TTL_MS = 30_000;

async function resolveProvidersForModel(modelName: string): Promise<ResolvedProvider[]> {
  const cacheKey = modelName;
  const cached = providerCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.providers;
  }

  const providers: ResolvedProvider[] = [];

  try {
    const { db } = await import("../db");
    const { eq, and } = await import("drizzle-orm");
    const { models: m, providers: p } = await import("@shared/schema");

    const rows = await db
      .select({
        providerId: m.providerId,
        baseUrl: p.baseUrl,
        apiKey: p.apiKey,
        providerName: p.name,
        modelId: m.modelId,
        pricingPrompt: m.pricingPrompt,
        pricingCompletion: m.pricingCompletion,
      })
      .from(m)
      .innerJoin(p, eq(m.providerId, p.id))
      .where(and(eq(m.modelId, modelName), eq(p.isEnabled, true), eq(m.isEnabled, true)));

    for (const row of rows) {
      providers.push({
        providerId: row.providerId,
        baseUrl: row.baseUrl,
        apiKey: row.apiKey,
        apiFormat: row.providerName.toLowerCase().includes("anthropic") ? "anthropic" : "openai",
        modelName: row.modelId,
        pricingPrompt: row.pricingPrompt ?? 0,
        pricingCompletion: row.pricingCompletion ?? 0,
      });
    }
  } catch (err) {
    console.error("[router] DB lookup failed:", err);
  }

  if (providers.length === 0) {
    const legacyMap: Record<string, { baseUrl: string; apiKeyEnv: string }> = {
      "gpt-4o": { baseUrl: "https://api.openai.com/v1", apiKeyEnv: "UPSTREAM_OPENAI_API_KEY" },
      "gpt-4o-mini": { baseUrl: "https://api.openai.com/v1", apiKeyEnv: "UPSTREAM_OPENAI_API_KEY" },
      "gpt-4-turbo": { baseUrl: "https://api.openai.com/v1", apiKeyEnv: "UPSTREAM_OPENAI_API_KEY" },
      "gpt-4": { baseUrl: "https://api.openai.com/v1", apiKeyEnv: "UPSTREAM_OPENAI_API_KEY" },
      "gpt-3.5-turbo": { baseUrl: "https://api.openai.com/v1", apiKeyEnv: "UPSTREAM_OPENAI_API_KEY" },
      "claude-sonnet-4-20250514": { baseUrl: "https://api.anthropic.com/v1", apiKeyEnv: "UPSTREAM_ANTHROPIC_API_KEY" },
      "claude-sonnet-4": { baseUrl: "https://api.anthropic.com/v1", apiKeyEnv: "UPSTREAM_ANTHROPIC_API_KEY" },
      "claude-3.5-sonnet": { baseUrl: "https://api.anthropic.com/v1", apiKeyEnv: "UPSTREAM_ANTHROPIC_API_KEY" },
      "claude-3-haiku": { baseUrl: "https://api.anthropic.com/v1", apiKeyEnv: "UPSTREAM_ANTHROPIC_API_KEY" },
      "claude-opus-4": { baseUrl: "https://api.anthropic.com/v1", apiKeyEnv: "UPSTREAM_ANTHROPIC_API_KEY" },
      "gemini-2.5-pro": { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", apiKeyEnv: "UPSTREAM_GEMINI_API_KEY" },
      "gemini-2.0-flash": { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", apiKeyEnv: "UPSTREAM_GEMINI_API_KEY" },
      "gemini-1.5-pro": { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", apiKeyEnv: "UPSTREAM_GEMINI_API_KEY" },
      "deepseek-chat": { baseUrl: "https://api.deepseek.com/v1", apiKeyEnv: "UPSTREAM_DEEPSEEK_API_KEY" },
      "deepseek-reasoner": { baseUrl: "https://api.deepseek.com/v1", apiKeyEnv: "UPSTREAM_DEEPSEEK_API_KEY" },
      "llama-3.3-70b": { baseUrl: "https://api.groq.com/openai/v1", apiKeyEnv: "UPSTREAM_GROQ_API_KEY" },
      "llama-3.1-8b": { baseUrl: "https://api.groq.com/openai/v1", apiKeyEnv: "UPSTREAM_GROQ_API_KEY" },
      "mixtral-8x7b": { baseUrl: "https://api.groq.com/openai/v1", apiKeyEnv: "UPSTREAM_GROQ_API_KEY" },
    };

    const legacy = legacyMap[modelName];
    if (legacy) {
      const apiKey = process.env[legacy.apiKeyEnv];
      if (apiKey) {
        providers.push({
          providerId: 0,
          baseUrl: legacy.baseUrl,
          apiKey,
          apiFormat: modelName.startsWith("claude") ? "anthropic" : "openai",
          modelName,
          pricingPrompt: 0.000003,
          pricingCompletion: 0.000012,
        });
      }
    }

    const defaultKey = process.env.UPSTREAM_OPENAI_API_KEY;
    if (providers.length === 0 && defaultKey) {
      providers.push({
        providerId: 0,
        baseUrl: process.env.UPSTREAM_OPENAI_BASE_URL || "https://api.openai.com/v1",
        apiKey: defaultKey,
        apiFormat: "openai",
        modelName,
        pricingPrompt: 0.000003,
        pricingCompletion: 0.000012,
      });
    }
  }

  providerCache.set(cacheKey, { providers, expiresAt: Date.now() + CACHE_TTL_MS });
  return providers;
}

export function invalidateProviderCache(): void {
  providerCache.clear();
}

export async function resolveAndRoute(
  modelName: string,
  body: Record<string, unknown>,
  res: ExpressResponse,
  workspaceId: number,
  apiKeyId: number | null
): Promise<void> {
  const startTime = Date.now();
  const allProviders = await resolveProvidersForModel(modelName);

  if (allProviders.length === 0) {
    res.status(400).json({ error: { message: `Unsupported model: ${modelName}`, type: "invalid_model" } });
    return;
  }

  const providerIds = allProviders.map((p) => p.providerId);
  const ranked = health.getRankedProviders(providerIds);

  // Only attempt providers that are currently available (circuit closed or half-open).
  // Providers with an open circuit are excluded entirely until their cooldown expires.
  const sortedProviders = ranked
    .map((id) => allProviders.find((p) => p.providerId === id)!)
    .filter(Boolean);

  const isStream = body.stream === true;
  const attempts: RoutingAttempt[] = [];

  for (const providerConfig of sortedProviders) {
    const attemptStart = Date.now();
    try {
      const { response } = await (providerConfig.apiFormat === "anthropic"
        ? callAnthropic(providerConfig.baseUrl, providerConfig.apiKey, body as any, isStream)
        : callOpenAI(providerConfig.baseUrl, providerConfig.apiKey, body as any, isStream));

      const attemptLatency = Date.now() - attemptStart;

      if (response.status >= 500) {
        // 5xx — provider error; try next provider
        attempts.push({ providerId: providerConfig.providerId, latencyMs: attemptLatency, status: response.status, outcome: "error" });
        health.recordFailure(providerConfig.providerId);
        continue;
      }

      if (!response.ok) {
        // 4xx — client/config error; do NOT retry (surfacing to caller is correct)
        attempts.push({ providerId: providerConfig.providerId, latencyMs: attemptLatency, status: response.status, outcome: "error" });
        health.recordSuccess(providerConfig.providerId, attemptLatency);
        const errBody = await response.json().catch(() => ({})) as Record<string, unknown>;
        const errMsg = (errBody.error as any)?.message || "Provider rejected the request";
        setImmediate(() => {
          storage.logUsage({
            workspaceId,
            apiKeyId: apiKeyId ?? undefined,
            providerId: providerConfig.providerId,
            modelName,
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            costUsd: 0,
            status: response.status,
            durationMs: Date.now() - startTime,
            routingAttempts: attempts,
            attemptCount: attempts.length,
          }).catch(() => {});
        });
        res.status(response.status).json({ error: { message: errMsg, type: "provider_error" } });
        return;
      }

      health.recordSuccess(providerConfig.providerId, attemptLatency);
      attempts.push({ providerId: providerConfig.providerId, latencyMs: attemptLatency, status: response.status, outcome: "success" });

      if (isStream) {
        await handleStream(response, res, providerConfig, workspaceId, apiKeyId, attempts, startTime, modelName, body as any);
      } else {
        await handleNonStream(response, res, providerConfig, workspaceId, apiKeyId, attempts, startTime, modelName);
      }
      return;
    } catch (err: any) {
      const attemptLatency = Date.now() - attemptStart;
      const isTimeout = err?.name === "AbortError" || err?.code === "UND_ERR_CONNECT_TIMEOUT";
      attempts.push({ providerId: providerConfig.providerId, latencyMs: attemptLatency, status: isTimeout ? 0 : 0, outcome: "error" });
      health.recordFailure(providerConfig.providerId);
      console.error(`[router] Provider ${providerConfig.providerId} failed (${isTimeout ? "timeout" : "error"}):`, err?.message ?? err);
    }
  }

  res.status(502).json({ error: { message: "All providers failed", type: "gateway_error" } });

  setImmediate(() => {
    storage.logUsage({
      workspaceId,
      apiKeyId: apiKeyId ?? undefined,
      providerId: sortedProviders[0]?.providerId ?? 0,
      modelName,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      costUsd: 0,
      status: 502,
      durationMs: Date.now() - startTime,
      routingAttempts: attempts,
      attemptCount: attempts.length,
    }).catch(() => {});
  });
}

async function handleStream(
  response: globalThis.Response,
  res: any,
  providerConfig: ProviderConfig,
  workspaceId: number,
  apiKeyId: number | null,
  attempts: RoutingAttempt[],
  startTime: number,
  modelName: string,
  body: Record<string, unknown>
): Promise<void> {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let promptTokens = 0;
  let completionTokens = 0;
  let streamId = "";
  const streamCreated = Math.floor(Date.now() / 1000);
  let streamModel = providerConfig.modelName;

  const reader = (response as any).body?.getReader();
  if (!reader) {
    res.status(502).json({ error: { message: "Failed to read upstream response" } });
    return;
  }

  const decoder = new TextDecoder();
  let buffer = "";

  if (providerConfig.apiFormat === "anthropic") {
    let currentEvent = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("event: ")) {
          currentEvent = line.slice(7).trim();
        } else if (line.startsWith("data: ")) {
          const raw = line.slice(6).trim();
          if (!raw) continue;
          try {
            const parsed = JSON.parse(raw);
            if (currentEvent === "message_start" && parsed.message) {
              streamId = parsed.message.id || streamId;
              streamModel = parsed.message.model || streamModel;
              if (parsed.message.usage) promptTokens = parsed.message.usage.input_tokens || 0;
              const chunk = { id: streamId, object: "chat.completion.chunk", created: streamCreated, model: streamModel, choices: [{ index: 0, delta: { role: "assistant" } }] };
              res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            } else if (currentEvent === "content_block_delta" && parsed.delta?.type === "text_delta") {
              const chunk = { id: streamId, object: "chat.completion.chunk", created: streamCreated, model: streamModel, choices: [{ index: 0, delta: { content: parsed.delta.text } }] };
              res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            } else if (currentEvent === "message_delta") {
              completionTokens = parsed.usage?.output_tokens || 0;
              const total = promptTokens + completionTokens;
              const chunk = { id: streamId, object: "chat.completion.chunk", created: streamCreated, model: streamModel, choices: [{ index: 0, delta: {} }], usage: { prompt_tokens: promptTokens, completion_tokens: completionTokens, total_tokens: total } };
              res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            } else if (currentEvent === "message_stop") {
              res.write("data: [DONE]\n\n");
            }
          } catch {}
        }
      }
    }
  } else {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6).trim();
          if (data === "[DONE]") { res.write("data: [DONE]\n\n"); continue; }
          try {
            const parsed = JSON.parse(data);
            if (parsed.usage) {
              promptTokens = parsed.usage.prompt_tokens || 0;
              completionTokens = parsed.usage.completion_tokens || 0;
            }
          } catch {}
          res.write(`data: ${data}\n\n`);
        }
      }
    }
  }

  res.write("data: [DONE]\n\n");
  res.end();

  const totalTokens = promptTokens + completionTokens;
  const costUsd = promptTokens * providerConfig.pricingPrompt + completionTokens * providerConfig.pricingCompletion;

  setImmediate(() => {
    storage.logUsage({
      workspaceId,
      apiKeyId: apiKeyId ?? undefined,
      providerId: providerConfig.providerId,
      modelName,
      promptTokens,
      completionTokens,
      totalTokens,
      costUsd,
      status: 200,
      durationMs: Date.now() - startTime,
      routingAttempts: attempts,
      attemptCount: attempts.length,
    }).catch(() => {});
  });
}

async function handleNonStream(
  response: globalThis.Response,
  res: any,
  providerConfig: ProviderConfig,
  workspaceId: number,
  apiKeyId: number | null,
  attempts: RoutingAttempt[],
  startTime: number,
  modelName: string
): Promise<void> {
  const raw = await (response as any).json() as Record<string, unknown>;

  if (!(response as any).ok) {
    const errMsg = (raw.error as any)?.message || "Upstream provider error";
    setImmediate(() => {
      storage.logUsage({
        workspaceId,
        apiKeyId: apiKeyId ?? undefined,
        providerId: providerConfig.providerId,
        modelName,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        costUsd: 0,
        status: (response as any).status,
        durationMs: Date.now() - startTime,
        routingAttempts: attempts,
        attemptCount: attempts.length,
      }).catch(() => {});
    });
    res.status((response as any).status).json({ error: { message: errMsg, type: "provider_error" } });
    return;
  }

  let responseBody: Record<string, unknown>;
  let promptTokens = 0;
  let completionTokens = 0;

  if (providerConfig.apiFormat === "anthropic") {
    const normalized = normalizeAnthropicResponse(raw, providerConfig.modelName);
    responseBody = normalized.body;
    promptTokens = normalized.promptTokens;
    completionTokens = normalized.completionTokens;
  } else {
    responseBody = raw;
    const usage = raw.usage as any;
    promptTokens = usage?.prompt_tokens || 0;
    completionTokens = usage?.completion_tokens || 0;
  }

  const totalTokens = promptTokens + completionTokens;
  const costUsd = promptTokens * providerConfig.pricingPrompt + completionTokens * providerConfig.pricingCompletion;

  setImmediate(() => {
    storage.logUsage({
      workspaceId,
      apiKeyId: apiKeyId ?? undefined,
      providerId: providerConfig.providerId,
      modelName,
      promptTokens,
      completionTokens,
      totalTokens,
      costUsd,
      status: 200,
      durationMs: Date.now() - startTime,
      routingAttempts: attempts,
      attemptCount: attempts.length,
    }).catch(() => {});
  });

  res.json(responseBody);
}
