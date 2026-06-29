import type { Response as ExpressResponse } from "express";
import * as health from "./health";
import { callOpenAI } from "./adapters/openai";
import { callAnthropic, normalizeAnthropicResponse } from "./adapters/anthropic";
import { storage } from "../storage";
import { cacheGet, cacheSet } from "./cache/index";

function extractResponseText(body: Record<string, unknown>): string {
  const choices = body.choices as Array<{ message?: { content?: string } }> | undefined;
  if (!choices || choices.length === 0) return "";
  const content = choices[0]?.message?.content;
  return typeof content === "string" ? content : "";
}

function setResponseText(body: Record<string, unknown>, text: string): void {
  const choices = body.choices as Array<Record<string, unknown>> | undefined;
  if (!choices || choices.length === 0) return;
  const message = choices[0]?.message as Record<string, unknown> | undefined;
  if (message) message.content = text;
}

type ApiFormat = "openai" | "anthropic";

type ProviderConfig = {
  providerId: string;
  baseUrl: string;
  apiKey: string;
  apiFormat: ApiFormat;
  modelName: string;
  pricingPrompt: number;
  pricingCompletion: number;
};

type RoutingAttempt = {
  providerId: string;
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
    console.warn(`[router] No provider found for model '${modelName}' in database`);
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
  workspaceId: string,
  apiKeyId: string | null,
  featureId?: string
): Promise<void> {
  const startTime = Date.now();
  const isStream = body.stream === true;

  const cacheControl = (body as any).cache;
  const cacheEnabled = cacheControl !== false && !isStream;

  if (cacheEnabled) {
    const threshold = typeof cacheControl?.threshold === "number" ? cacheControl.threshold : undefined;
    const cacheResult = await cacheGet({
      workspaceId,
      model: modelName,
      messages: body.messages as Array<{ role: string; content: string }>,
      systemPrompt: body.system_prompt as string | undefined,
      threshold,
    });

    if (cacheResult.hit) {
      res.setHeader("X-Cache", "HIT");
      if (cacheResult.similarity !== undefined) {
        res.setHeader("X-Cache-Similarity", String(cacheResult.similarity));
      }
      setImmediate(() => {
        const usage = (cacheResult.response as any)?.usage || {};
        storage.logUsage({
          workspaceId,
          apiKeyId: apiKeyId ?? undefined,
          providerId: "__cache__",
          modelName,
          promptTokens: usage.prompt_tokens || 0,
          completionTokens: usage.completion_tokens || 0,
          totalTokens: (usage.prompt_tokens || 0) + (usage.completion_tokens || 0),
          costUsd: 0,
          status: 200,
          durationMs: Date.now() - startTime,
          featureId,
        }).catch(() => {});
      });
      res.json(cacheResult.response);
      return;
    }

    res.setHeader("X-Cache", "MISS");
  }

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
            featureId,
          }).catch(() => {});
        });
        res.status(response.status).json({ error: { message: errMsg, type: "provider_error" } });
        return;
      }

      health.recordSuccess(providerConfig.providerId, attemptLatency);
      attempts.push({ providerId: providerConfig.providerId, latencyMs: attemptLatency, status: response.status, outcome: "success" });

      if (isStream) {
        await handleStream(response, res, providerConfig, workspaceId, apiKeyId, attempts, startTime, modelName, body as any, featureId);
      } else {
        await handleNonStream(response, res, providerConfig, workspaceId, apiKeyId, attempts, startTime, modelName, featureId, body as any, cacheEnabled);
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
      providerId: sortedProviders[0]?.providerId ?? "",
      modelName,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      costUsd: 0,
      status: 502,
      durationMs: Date.now() - startTime,
      routingAttempts: attempts,
      attemptCount: attempts.length,
      featureId,
    }).catch(() => {});
  });
}

async function handleStream(
  response: globalThis.Response,
  res: any,
  providerConfig: ProviderConfig,
  workspaceId: string,
  apiKeyId: string | null,
  attempts: RoutingAttempt[],
  startTime: number,
  modelName: string,
  body: Record<string, unknown>,
  featureId?: string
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
  let accumulatedContent = "";

  if (providerConfig.apiFormat === "anthropic") {
    let currentEvent = "";
    let currentBlockIndex = 0;
    let pendingToolCall: { index: number; id: string; name: string; arguments: string } | null = null;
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
            } else if (currentEvent === "content_block_start") {
              currentBlockIndex = parsed.index || 0;
              if (parsed.content_block?.type === "tool_use") {
                pendingToolCall = { index: currentBlockIndex, id: parsed.content_block.id, name: parsed.content_block.name, arguments: "" };
                const chunk = { id: streamId, object: "chat.completion.chunk", created: streamCreated, model: streamModel, choices: [{ index: 0, delta: { tool_calls: [{ index: currentBlockIndex, id: parsed.content_block.id, type: "function", function: { name: parsed.content_block.name, arguments: "" } }] } }] };
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
              }
            } else if (currentEvent === "content_block_delta") {
              if (parsed.delta?.type === "text_delta") {
                accumulatedContent += parsed.delta.text || "";
                const chunk = { id: streamId, object: "chat.completion.chunk", created: streamCreated, model: streamModel, choices: [{ index: 0, delta: { content: parsed.delta.text } }] };
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
              } else if (parsed.delta?.type === "input_json_delta" && pendingToolCall) {
                pendingToolCall.arguments += parsed.delta.partial_json || "";
                const chunk = { id: streamId, object: "chat.completion.chunk", created: streamCreated, model: streamModel, choices: [{ index: 0, delta: { tool_calls: [{ index: pendingToolCall.index, id: pendingToolCall.id, type: "function", function: { arguments: parsed.delta.partial_json || "" } }] } }] };
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
              }
            } else if (currentEvent === "content_block_stop") {
              if (pendingToolCall) {
                pendingToolCall = null;
              }
            } else if (currentEvent === "message_delta") {
              completionTokens = parsed.usage?.output_tokens || 0;
              const delta: Record<string, any> = {};
              if (parsed.delta?.stop_reason) {
                const stopMap: Record<string, string> = { end_turn: "stop", max_tokens: "length", stop_sequence: "stop" };
                delta.finish_reason = stopMap[parsed.delta.stop_reason] || parsed.delta.stop_reason || "stop";
              }
              const chunk = { id: streamId, object: "chat.completion.chunk", created: streamCreated, model: streamModel, choices: [{ index: 0, delta: {} }], usage: { prompt_tokens: promptTokens, completion_tokens: completionTokens, total_tokens: promptTokens + completionTokens } };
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
            const deltaContent = parsed.choices?.[0]?.delta?.content;
            if (typeof deltaContent === "string") accumulatedContent += deltaContent;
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

  // ── Post-stream response scan (flag/audit only — stream already sent) ──
  if (accumulatedContent) {
    setImmediate(async () => {
      try {
        const { scanResponse } = await import("../middleware/firewall");
        const result = await scanResponse(accumulatedContent, workspaceId);
        const logDetections = [...result.flag, ...result.audit, ...result.redact];
        for (const d of logDetections) {
          await storage.logFirewallDetection({
            workspaceId,
            apiKeyId: apiKeyId ?? undefined,
            modelName,
            detectionType: d.type,
            action: "flag",
            matched: d.matched,
            severity: d.severity,
            messagePreview: d.matched.slice(0, 200),
          }).catch(() => {});
        }
      } catch {}
    });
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
      featureId,
    }).catch(() => {});
  });
}

async function handleNonStream(
  response: globalThis.Response,
  res: any,
  providerConfig: ProviderConfig,
  workspaceId: string,
  apiKeyId: string | null,
  attempts: RoutingAttempt[],
  startTime: number,
  modelName: string,
  featureId?: string,
  body?: Record<string, unknown>,
  cacheEnabled?: boolean,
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
        featureId,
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

  // ── Response scanning ──────────────────────────────────────────────────
  const responseText = extractResponseText(responseBody);
  let firewallResult: { shouldBlock: boolean; shouldRedact: boolean; block: any[]; redact: any[]; flag: any[]; audit: any[]; all: any[]; redactedMessages?: unknown[] } | null = null;

  if (responseText) {
    const { scanResponse } = await import("../middleware/firewall");
    firewallResult = await scanResponse(responseText, workspaceId);
  }

  const firewallBlocked = firewallResult?.shouldBlock ?? false;
  const firewallRedacted = firewallResult?.shouldRedact ?? false;

  if (firewallBlocked) {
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
        status: 400,
        durationMs: Date.now() - startTime,
        routingAttempts: attempts,
        attemptCount: attempts.length,
        featureId,
      }).catch(() => {});
    });

    if (firewallResult) {
      setImmediate(async () => {
        for (const d of firewallResult.block) {
          await storage.logFirewallDetection({
            workspaceId,
            apiKeyId: apiKeyId ?? undefined,
            modelName,
            detectionType: d.type,
            action: "block",
            matched: d.matched,
            severity: d.severity,
            messagePreview: d.matched.slice(0, 200),
          }).catch(() => {});
        }
      });
    }

    res.status(400).json({
      error: {
        message: "Response blocked by firewall policy",
        type: "firewall_blocked",
        firewall: (firewallResult?.block ?? []).map((d: any) => ({ type: d.type, severity: d.severity, matched: d.matched })),
      },
    });
    return;
  }

  if (firewallRedacted && firewallResult?.redactedMessages?.[0]) {
    setResponseText(responseBody, String(firewallResult.redactedMessages[0]));
  }

  // ── Log flag/audit for response ──────────────────────────────────────────
  const logDetections = [...(firewallResult?.flag ?? []), ...(firewallResult?.audit ?? [])];
  if (logDetections.length > 0) {
    setImmediate(async () => {
      for (const d of logDetections) {
        await storage.logFirewallDetection({
          workspaceId,
          apiKeyId: apiKeyId ?? undefined,
          modelName,
          detectionType: d.type,
          action: d.action,
          matched: d.matched,
          severity: d.severity,
          messagePreview: d.matched.slice(0, 200),
        }).catch(() => {});
      }
    });
  }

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
      featureId,
    }).catch(() => {});
  });

  if (cacheEnabled && body) {
    setImmediate(() => {
      cacheSet({
        workspaceId,
        model: modelName,
        messages: body.messages as Array<{ role: string; content: string }>,
        systemPrompt: body.system_prompt as string | undefined,
        responseBody: responseBody,
        promptTokens,
        completionTokens,
      }).catch(() => {});
    });
  }

  // ── X-Firewall headers ──────────────────────────────────────────────────
  if (firewallResult && (firewallResult.all.length > 0 || firewallRedacted)) {
    res.setHeader("X-Firewall-Status", firewallRedacted ? "redact" : "flag");
    const types = Array.from(new Set(firewallResult.all.map((d: any) => d.type))).join(",");
    if (types) res.setHeader("X-Firewall-Detections", String(firewallResult.all.length));
    if (types) res.setHeader("X-Firewall-Types", types);
  }

  res.json(responseBody);
}
