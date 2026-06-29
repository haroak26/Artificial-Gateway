import { storage } from "../storage";
import { createBlocklistMatcher } from "./detectors/topic";
import { scanInjection } from "./detectors/injection";
import { scanPII } from "./detectors/pii";
import { scanCode } from "./detectors/code";
import type { BlocklistEntry } from "./detectors/topic";
import { db } from "../db";
import { eq } from "drizzle-orm";
import { models, providers } from "@shared/schema";

const ML_CLASSIFIER_TIMEOUT = 2_000;
const LLM_JUDGE_TIMEOUT = 8_000;

// ── Types ────────────────────────────────────────────────────────────────

export interface Detection {
  type: "injection" | "pii" | "code_leak" | "topic_policy";
  action: "block" | "redact" | "flag" | "audit";
  matched: string;
  severity: "low" | "medium" | "high" | "critical";
  ruleId?: string;
  messageIndex: number;
  start: number;
  end: number;
}

export interface ScanResult {
  shouldBlock: boolean;
  shouldRedact: boolean;
  block: Detection[];
  redact: Detection[];
  flag: Detection[];
  audit: Detection[];
  all: Detection[];
  redactedMessages?: unknown[];
}

interface DetectionTypeConfig {
  enabled: boolean;
  action: "block" | "redact" | "flag" | "audit";
}

interface FirewallConfig {
  enabled: boolean;
  detectionTypes: Record<string, DetectionTypeConfig>;
  piiTypes: Record<string, { enabled: boolean }>;
  scannerMode: "regex" | "ml" | "hybrid";
  modelAccessMode: "allow_all" | "block_all" | "allow_selected" | "block_selected";
  allowedProviderIds: string[] | null;
  blockedProviderIds: string[] | null;
  allowedModelIds: string[] | null;
  blockedModelIds: string[] | null;
  customRegexRules: { id: string; pattern: string; action: string; enabled: boolean }[];
  blocklist: BlocklistEntry[];
  responseScanningEnabled: boolean;
  mlClassifierEnabled: boolean;
  mlClassifierThreshold: number;
  llmSecondaryEnabled: boolean;
  llmJudgeModel: string;
  llmJudgePrompt: string;
}

// ── Config caching ────────────────────────────────────────────────────────

const configCache = new Map<string, { config: FirewallConfig; expiresAt: number }>();
const CACHE_TTL_MS = 30_000;

function getCachedConfig(workspaceId: string): FirewallConfig | undefined {
  const entry = configCache.get(workspaceId);
  if (entry && Date.now() < entry.expiresAt) return entry.config;
  configCache.delete(workspaceId);
  return undefined;
}

function setCachedConfig(workspaceId: string, config: FirewallConfig): void {
  configCache.set(workspaceId, { config, expiresAt: Date.now() + CACHE_TTL_MS });
}

export function clearFirewallCache(workspaceId?: string): void {
  if (workspaceId) {
    configCache.delete(workspaceId);
  } else {
    configCache.clear();
  }
}

// ── Text extraction ───────────────────────────────────────────────────────

function extractMessageText(msg: unknown): string {
  if (!msg || typeof msg !== "object") return String(msg ?? "");
  const m = msg as Record<string, unknown>;
  const content = m.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part: unknown) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object") {
          const p = part as Record<string, unknown>;
          if (p.type === "text") return String(p.text ?? "");
        }
        return "";
      })
      .join(" ");
  }
  return "";
}

function extractAllMessagesText(messages: unknown[]): { fullText: string; messageOffsets: number[] } {
  const offsets: number[] = [];
  const parts: string[] = [];
  for (let i = 0; i < messages.length; i++) {
    const text = extractMessageText(messages[i]);
    offsets.push(parts.join(" ").length + (parts.length > 0 ? 1 : 0));
    parts.push(text);
  }
  return { fullText: parts.join(" "), messageOffsets: offsets };
}

function findMessageIndex(charIndex: number, offsets: number[]): number {
  for (let i = offsets.length - 1; i >= 0; i--) {
    if (charIndex >= offsets[i]) return i;
  }
  return 0;
}

// ── Redaction engine ──────────────────────────────────────────────────────

function redactMessageText(content: string, detections: Detection[]): string {
  const sorted = [...detections]
    .filter((d) => d.action === "redact")
    .sort((a, b) => b.start - a.start);

  let result = content;
  for (const d of sorted) {
    const localStart = Math.max(0, d.start);
    const localEnd = Math.min(result.length, d.end);
    if (localStart < localEnd) {
      result = result.slice(0, localStart) + "[REDACTED]" + result.slice(localEnd);
    }
  }
  return result;
}

function applyRedactions(
  messages: unknown[],
  detections: Detection[],
  offsets: number[]
): unknown[] {
  const byMessage = new Map<number, Detection[]>();
  for (const d of detections) {
    if (d.action === "redact") {
      const arr = byMessage.get(d.messageIndex) ?? [];
      arr.push(d);
      byMessage.set(d.messageIndex, arr);
    }
  }

  if (byMessage.size === 0) return messages;

  return messages.map((msg, idx) => {
    const msgDetections = byMessage.get(idx);
    if (!msgDetections) return msg;
    const m = msg as Record<string, unknown>;
    const content = m.content;
    if (typeof content === "string") {
      const redacted = redactMessageText(
        content,
        msgDetections.map((d) => ({
          ...d,
          start: d.start - offsets[idx],
          end: d.end - offsets[idx],
        }))
      );
      return { ...m, content: redacted };
    }
    return msg;
  });
}

// ── Custom regex rules ────────────────────────────────────────────────────

function scanCustomRegexes(
  text: string,
  rules: { id: string; pattern: string; action: string; enabled: boolean }[]
): Detection[] {
  const detections: Detection[] = [];
  for (const rule of rules) {
    if (!rule.enabled) continue;
    try {
      const re = new RegExp(rule.pattern, "gi");
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        detections.push({
          type: "topic_policy",
          action: rule.action as Detection["action"],
          matched: m[0].length > 120 ? m[0].slice(0, 120) + "..." : m[0],
          severity: "high",
          ruleId: rule.id,
          messageIndex: 0,
          start: m.index,
          end: m.index + m[0].length,
        });
        if (m.index === re.lastIndex) re.lastIndex++;
      }
    } catch {
      // skip invalid regex
    }
  }
  return detections;
}

// ── Shared text scanning (used by both prompt and response scanners) ───────

function scanText(
  text: string,
  config: FirewallConfig,
  messageOffsets?: number[],
): Detection[] {
  const detections: Detection[] = [];
  const dt = config.detectionTypes;

  const addDetections = (
    type: Detection["type"],
    action: Detection["action"],
    severity: Detection["severity"],
    matches: { matched: string; severity: string; start: number; end: number }[],
  ) => {
    for (const m of matches) {
      detections.push({
        type,
        action,
        matched: m.matched,
        severity: m.severity as Detection["severity"],
        messageIndex: messageOffsets ? findMessageIndex(m.start, messageOffsets) : 0,
        start: m.start,
        end: m.end,
      });
    }
  };

  if (dt.injection?.enabled) {
    const scannerMode = config.scannerMode ?? "regex";

    if (scannerMode === "regex" || scannerMode === "hybrid") {
      addDetections("injection", dt.injection.action, "high", scanInjection(text));
    }
  }

  if (dt.pii?.enabled) {
    const rawPiiMatches = scanPII(text);
    const piiTypeSettings = config.piiTypes;

    for (const m of rawPiiMatches) {
      const piiEntry = piiTypeSettings?.[m.type];
      if (piiEntry !== undefined && !piiEntry.enabled) continue;
      detections.push({
        type: "pii",
        action: dt.pii!.action,
        matched: m.matched,
        severity: m.severity as Detection["severity"],
        messageIndex: messageOffsets ? findMessageIndex(m.start, messageOffsets) : 0,
        start: m.start,
        end: m.end,
      });
    }
  }

  if (dt.codeLeakage?.enabled) {
    addDetections("code_leak", dt.codeLeakage.action, "high", scanCode(text));
  }

  if (dt.topicPolicy?.enabled) {
    const matcher = createBlocklistMatcher(config.blocklist);
    const topicMatches = matcher.search(text);
    for (const m of topicMatches) {
      detections.push({
        type: "topic_policy",
        action: dt.topicPolicy.action,
        matched: m.matched,
        severity: "medium",
        messageIndex: messageOffsets ? findMessageIndex(m.start, messageOffsets) : 0,
        start: m.start,
        end: m.end,
      });
    }
  }

  const customMatches = scanCustomRegexes(text, config.customRegexRules);
  for (const m of customMatches) {
    detections.push(m);
  }

  return detections;
}

function categorizeDetections(allDetections: Detection[]): ScanResult {
  const result: ScanResult = {
    shouldBlock: false,
    shouldRedact: false,
    block: [],
    redact: [],
    flag: [],
    audit: [],
    all: allDetections,
  };

  for (const d of allDetections) {
    switch (d.action) {
      case "block":
        result.block.push(d);
        result.shouldBlock = true;
        break;
      case "redact":
        result.redact.push(d);
        result.shouldRedact = true;
        break;
      case "flag":
        result.flag.push(d);
        break;
      case "audit":
        result.audit.push(d);
        break;
    }
  }
  return result;
}

async function loadFirewallConfig(workspaceId: string): Promise<{
  config: FirewallConfig;
  exists: boolean;
}> {
  let config = getCachedConfig(workspaceId);
  if (config) return { config, exists: true };

  const raw = await storage.getFirewallConfig(workspaceId);
  if (raw) {
    config = {
      enabled: raw.enabled ?? false,
      detectionTypes: (raw.detectionTypes as Record<string, DetectionTypeConfig>) ?? {},
      piiTypes: (raw as any).piiTypes ?? {},
      scannerMode: (raw as any).scannerMode ?? "regex",
      modelAccessMode: (raw as any).modelAccessMode ?? "allow_all",
      allowedProviderIds: (raw as any).allowedProviderIds ?? null,
      blockedProviderIds: (raw as any).blockedProviderIds ?? null,
      allowedModelIds: (raw as any).allowedModelIds ?? null,
      blockedModelIds: (raw as any).blockedModelIds ?? null,
      customRegexRules: (raw.customRegexRules as any[]) ?? [],
      blocklist: (raw.blocklist as BlocklistEntry[]) ?? [],
      responseScanningEnabled: (raw as any).responseScanningEnabled ?? false,
      mlClassifierEnabled: (raw as any).mlClassifierEnabled ?? false,
      mlClassifierThreshold: (raw as any).mlClassifierThreshold ?? 0.6,
      llmSecondaryEnabled: (raw as any).llmSecondaryEnabled ?? false,
      llmJudgeModel: (raw as any).llmJudgeModel ?? "",
      llmJudgePrompt: (raw as any).llmJudgePrompt ?? "",
    } as FirewallConfig;
    setCachedConfig(workspaceId, config);
    return { config, exists: true };
  }

  return {
    config: { enabled: false, detectionTypes: {}, piiTypes: {}, scannerMode: "regex", modelAccessMode: "allow_all", allowedProviderIds: null, blockedProviderIds: null, allowedModelIds: null, blockedModelIds: null, customRegexRules: [], blocklist: [], responseScanningEnabled: false, mlClassifierEnabled: false, mlClassifierThreshold: 0.6, llmSecondaryEnabled: false, llmJudgeModel: "", llmJudgePrompt: "" },
    exists: false,
  };
}

// ── Prompt scan ────────────────────────────────────────────────────────────

export async function scanPrompt(
  messages: unknown[],
  workspaceId: string,
  apiKeyId: string | null,
  keyOverride?: Record<string, unknown> | null,
): Promise<ScanResult> {
  const empty: ScanResult = { shouldBlock: false, shouldRedact: false, block: [], redact: [], flag: [], audit: [], all: [] };

  if (!messages || !Array.isArray(messages) || messages.length === 0) return empty;

  const { config, exists } = await loadFirewallConfig(workspaceId);
  if (!exists || !config.enabled) return empty;

  // Merge per-key override
  if (keyOverride && typeof keyOverride === "object") {
    const ko = keyOverride as Record<string, unknown>;
    if (ko.enabled !== undefined) config.enabled = ko.enabled as boolean;
    if (ko.detectionTypes && typeof ko.detectionTypes === "object") {
      Object.assign(config.detectionTypes, ko.detectionTypes);
    }
    if (!config.enabled) return empty;
  }

  const { fullText, messageOffsets } = extractAllMessagesText(messages);
  if (fullText.length === 0) return empty;

  const allDetections = scanText(fullText, config, messageOffsets);
  const injAction = config.detectionTypes.injection?.action ?? "block";
  const injEnabled = config.detectionTypes.injection?.enabled ?? false;

  // ── Transformers.js ML scanner (async, best-effort) ─────────────────────
  if (injEnabled && (config.scannerMode === "ml" || config.scannerMode === "hybrid")) {
    try {
      const { scanInjectionML } = await import("./detectors/injection-ml");
      const mlMatches = await scanInjectionML(fullText);
      for (const m of mlMatches) {
        allDetections.push({
          type: "injection",
          action: injAction,
          matched: m.matched,
          severity: m.severity as Detection["severity"],
          messageIndex: findMessageIndex(m.start, messageOffsets),
          start: m.start,
          end: m.end,
        });
      }
    } catch (err) {
      console.error("[firewall] Transformers.js scanner error:", err);
    }
  }

  // ── ML Classifier (async, best-effort) ─────────────────────────────────
  if (config.mlClassifierEnabled) {
    try {
      const { classifyInjection } = await import("./classifiers/ml");
      const mlResult = await Promise.race([
        classifyInjection(fullText, config.mlClassifierThreshold ?? 0.6),
        new Promise<null>((_, reject) =>
          setTimeout(() => reject(new Error("ML timeout")), ML_CLASSIFIER_TIMEOUT),
        ),
      ]);
      if (mlResult && mlResult.isInjection) {
        allDetections.push({
          type: "injection",
          action: injAction,
          matched: `[ML] ${mlResult.label} (score: ${mlResult.score})`,
          severity: mlResult.score > 0.8 ? "high" : "medium",
          messageIndex: 0,
          start: 0,
          end: fullText.length,
        });
      }
    } catch {
      // ML classifier failed silently; rule-based scan still applies
    }
  }

  // ── LLM Secondary Check (async, best-effort) ───────────────────────────
  if (config.llmSecondaryEnabled) {
    try {
      const { judgeWithLLM } = await import("./classifiers/llm");
      const llmResult = await Promise.race([
        judgeWithLLM(fullText, {
          modelName: config.llmJudgeModel || undefined,
          customPrompt: config.llmJudgePrompt || undefined,
        }),
        new Promise<null>((_, reject) =>
          setTimeout(() => reject(new Error("LLM timeout")), LLM_JUDGE_TIMEOUT),
        ),
      ]);
      if (llmResult && llmResult.isInjection && llmResult.confidence >= 0.5) {
        allDetections.push({
          type: "injection",
          action: injAction,
          matched: `[LLM] ${llmResult.reasoning} (confidence: ${llmResult.confidence})`,
          severity: llmResult.confidence > 0.8 ? "high" : "medium",
          messageIndex: 0,
          start: 0,
          end: fullText.length,
        });
      }
    } catch {
      // LLM judge failed silently; rule-based scan still applies
    }
  }

  const result = categorizeDetections(allDetections);

  if (result.shouldRedact) {
    result.redactedMessages = applyRedactions(messages, allDetections, messageOffsets);
  }

  return result;
}

// ── Response scan ──────────────────────────────────────────────────────────

export async function scanResponse(
  text: string,
  workspaceId: string,
): Promise<ScanResult> {
  const empty: ScanResult = { shouldBlock: false, shouldRedact: false, block: [], redact: [], flag: [], audit: [], all: [] };

  if (!text) return empty;

  const { config } = await loadFirewallConfig(workspaceId);
  if (!config.enabled || !config.responseScanningEnabled) return empty;

  const allDetections = scanText(text, config);
  const result = categorizeDetections(allDetections);

  // Response redaction — redact in-place in the response string
  if (result.shouldRedact) {
    let redacted = text;
    const sorted = [...allDetections]
      .filter((d) => d.action === "redact")
      .sort((a, b) => b.start - a.start);
    for (const d of sorted) {
      const start = Math.max(0, d.start);
      const end = Math.min(redacted.length, d.end);
      if (start < end) {
        redacted = redacted.slice(0, start) + "[REDACTED]" + redacted.slice(end);
      }
    }
    result.redactedMessages = [redacted];
  }

  return result;
}

// ── Model / Provider access enforcement ───────────────────────────────────

export async function enforceModelAccess(
  modelName: string,
  workspaceId: string,
): Promise<{ allowed: boolean; reason?: string }> {
  const { config } = await loadFirewallConfig(workspaceId);
  const mode = config.modelAccessMode ?? "allow_all";

  if (mode === "allow_all") return { allowed: true };
  if (mode === "block_all") return { allowed: false, reason: "All models are blocked by guardrails" };

  // Resolve model -> provider
  let providerId: string | undefined;
  try {
    const [modelRow] = await db
      .select({ providerId: models.providerId })
      .from(models)
      .where(eq(models.modelId, modelName))
      .limit(1);
    providerId = modelRow?.providerId;
  } catch {
    // If we can't resolve, be permissive
    return { allowed: true };
  }

  if (mode === "allow_selected") {
    const allowedModels = config.allowedModelIds ?? [];
    const allowedProviders = config.allowedProviderIds ?? [];

    if (allowedModels.length > 0 && !allowedModels.includes(modelName)) {
      return { allowed: false, reason: `Model "${modelName}" is not in the allowed list` };
    }
    if (providerId && allowedProviders.length > 0 && !allowedProviders.includes(providerId)) {
      return { allowed: false, reason: `Provider for "${modelName}" is not in the allowed list` };
    }
    return { allowed: true };
  }

  if (mode === "block_selected") {
    const blockedModels = config.blockedModelIds ?? [];
    const blockedProviders = config.blockedProviderIds ?? [];

    if (blockedModels.length > 0 && blockedModels.includes(modelName)) {
      return { allowed: false, reason: `Model "${modelName}" is in the blocked list` };
    }
    if (providerId && blockedProviders.length > 0 && blockedProviders.includes(providerId)) {
      return { allowed: false, reason: `Provider for "${modelName}" is in the blocked list` };
    }
    return { allowed: true };
  }

  return { allowed: true };
}

// ── Request handler (called directly from v1Proxy) ────────────────────────

import type { Request, Response } from "express";

export async function handleFirewall(
  req: Request,
  res: Response,
  workspaceId: string,
  apiKeyId: string | null,
): Promise<{ blocked: boolean }> {
  const keyHash = (req as any).keyHash as string | undefined;

  // Load per-key override if applicable
  let keyOverride: Record<string, unknown> | null | undefined;
  if (keyHash) {
    try {
      const keyRecord = await storage.getFullApiKeyByHash(keyHash);
      keyOverride = keyRecord?.firewallOverride as Record<string, unknown> | null | undefined;
    } catch {
      // ignore
    }
  }

  // ── Model access enforcement ───────────────────────────────────────────
  const requestedModel = (req.body as any)?.model as string | undefined;
  if (requestedModel) {
    const accessCheck = await enforceModelAccess(requestedModel, workspaceId);
    if (!accessCheck.allowed) {
      res.status(403).json({
        error: {
          message: accessCheck.reason ?? "Model access denied by guardrails",
          type: "guardrails_blocked",
        },
      });
      return { blocked: true };
    }
  }

  const messages = (req.body as any)?.messages as unknown[] | undefined;
  if (!messages || !Array.isArray(messages)) return { blocked: false };

  const scanResult = await scanPrompt(messages, workspaceId, apiKeyId, keyOverride);

  if (scanResult.shouldBlock) {
    setImmediate(async () => {
      for (const d of scanResult.block) {
        await storage.logFirewallDetection({
          workspaceId,
          apiKeyId: apiKeyId ?? undefined,
          modelName: String((req.body as any)?.model ?? ""),
          detectionType: d.type,
          action: "block",
          matched: d.matched,
          severity: d.severity,
          messagePreview: d.matched.slice(0, 200),
        }).catch(() => {});
      }
    });

    res.status(400).json({
      error: {
        message: "Prompt blocked by firewall",
        type: "firewall_blocked",
        firewall: scanResult.block.map((d) => ({
          type: d.type,
          severity: d.severity,
          matched: d.matched,
        })),
      },
    });
    return { blocked: true };
  }

  if (scanResult.shouldRedact && scanResult.redactedMessages) {
    (req.body as any).messages = scanResult.redactedMessages;
  }

  const logDetections = [...scanResult.flag, ...scanResult.audit];
  if (logDetections.length > 0) {
    setImmediate(async () => {
      for (const d of logDetections) {
        await storage.logFirewallDetection({
          workspaceId,
          apiKeyId: apiKeyId ?? undefined,
          modelName: String((req.body as any)?.model ?? ""),
          detectionType: d.type,
          action: d.action,
          matched: d.matched,
          severity: d.severity,
          messagePreview: d.matched.slice(0, 200),
        }).catch(() => {});
      }
    });
  }

  return { blocked: false };
}
