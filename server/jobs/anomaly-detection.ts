import { db } from "../db";
import { storage } from "../storage";
import { apiKeys, usageLogs } from "@shared/schema";
import { sql, eq, gte, and } from "drizzle-orm";

const costWindows = new Map<string, number[]>();
const LIQUID_API_URL = process.env.LIQUID_ANOMALY_BASE_URL;
const LIQUID_API_KEY = process.env.LIQUID_ANOMALY_API_KEY;

function zScore(values: number[], current: number): number {
  if (values.length < 6) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const std = Math.sqrt(values.reduce((sq, x) => sq + (x - mean) ** 2, 0) / values.length);
  if (std === 0) return 0;
  return (current - mean) / std;
}

async function callExternalModel(keyData: Array<{ apiKeyId: string; features: number[] }>): Promise<Map<string, number>> {
  if (!LIQUID_API_URL || !LIQUID_API_KEY) {
    return new Map();
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(`${LIQUID_API_URL}/v1/anomaly/detect`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${LIQUID_API_KEY}`,
      },
      body: JSON.stringify({ keys: keyData }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return new Map();
    const data = await res.json();
    const scores = new Map<string, number>();
    for (const item of data.scores || []) {
      scores.set(item.apiKeyId, item.score);
    }
    return scores;
  } catch {
    return new Map();
  }
}

export async function checkAnomalies(): Promise<number> {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const activeKeys = await db
    .select({ id: apiKeys.id, name: apiKeys.name, workspaceId: apiKeys.workspaceId, monthlySpendLimit: apiKeys.monthlySpendLimit })
    .from(apiKeys)
    .where(and(
      eq(apiKeys.environment, "production"),
      sql`${apiKeys.expiresAt} IS NULL OR ${apiKeys.expiresAt} > ${now}`,
    ));

  let alertCount = 0;
  const batchForModel: Array<{ apiKeyId: string; features: number[] }> = [];

  for (const key of activeKeys) {
    const [row] = await db
      .select({
        currentCost: sql<number>`coalesce(sum(${usageLogs.costUsd}), 0)`,
        currentCount: sql<number>`count(*)::int`,
      })
      .from(usageLogs)
      .where(and(
        eq(usageLogs.apiKeyId, key.id),
        gte(usageLogs.createdAt, oneHourAgo),
      ));

    const currentCost = Number(row?.currentCost || 0);
    const currentCount = Number(row?.currentCount || 0);

    let window = costWindows.get(key.id) || [];
    window.push(currentCost);
    if (window.length > 168) window.shift();
    costWindows.set(key.id, window);

    const z = zScore(window, currentCost);
    if (z < 3.0) continue;

    let severity = "low";
    let score = Math.min(1, Math.max(0, (z - 2) / 8));

    if (z >= 6.0) {
      severity = "critical";
      score = 0.98;
    } else if (z >= 4.0) {
      severity = "high";
    } else {
      severity = "medium";
    }

    batchForModel.push({
      apiKeyId: key.id,
      features: [
        currentCost,
        currentCount,
        z,
        now.getUTCHours(),
        now.getUTCDay(),
      ],
    });

    let actionTaken = "alerted";
    if (severity === "critical" && key.monthlySpendLimit) {
      await storage.updateApiKey(key.id, { monthlySpendLimit: 0 });
      actionTaken = "key_suspended";
    }

    await storage.createAnomalyAlert({
      workspaceId: key.workspaceId,
      apiKeyId: key.id,
      alertType: "spike_cost",
      severity,
      score,
      metric: "cost_usd",
      currentValue: currentCost,
      expectedValue: window.length > 6
        ? window.reduce((a, b) => a + b, 0) / window.length
        : undefined,
      actionTaken,
    });
    alertCount++;
  }

  if (batchForModel.length > 0 && LIQUID_API_URL) {
    const externalScores = await callExternalModel(batchForModel);
    const apiKeyIds = batchForModel.map((b) => b.apiKeyId);
    for (const apiKeyId of apiKeyIds) {
      const extScore = externalScores.get(apiKeyId) || 0;
      if (extScore > 0.95) {
        const key = activeKeys.find((k) => k.id === apiKeyId);
        if (key) {
          await storage.createAnomalyAlert({
            workspaceId: key.workspaceId,
            apiKeyId: key.id,
            alertType: "spike_cost",
            severity: "critical",
            score: extScore,
            metric: "cost_usd",
            actionTaken: "alerted",
          });
          alertCount++;
        }
      }
    }
  }

  return alertCount;
}

export function startAnomalyDetectionScheduler(intervalMs = 300_000) {
  console.log("[anomaly] Detection scheduler started (interval:", intervalMs, "ms)");
  const timer = setInterval(() => {
    checkAnomalies().catch((err) => console.error("[anomaly] Detection error:", err));
  }, intervalMs);
  timer.unref();
  return timer;
}
