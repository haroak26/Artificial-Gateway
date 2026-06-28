export type CircuitState = "closed" | "open" | "half-open";

interface ProviderStats {
  state: CircuitState;
  failures: number;
  successes: number;
  lastFailureAt: number;
  latencySamples: number[];
  requestCount: number;
  errorCount: number;
  windowStart: number;
}

const FAILURE_THRESHOLD = 5;
const COOLDOWN_MS = 30_000;
const WINDOW_MS = 3_600_000;
const MAX_LATENCY_SAMPLES = 100;

const providerStats = new Map<number, ProviderStats>();

function getStats(providerId: number): ProviderStats {
  if (!providerStats.has(providerId)) {
    providerStats.set(providerId, {
      state: "closed",
      failures: 0,
      successes: 0,
      lastFailureAt: 0,
      latencySamples: [],
      requestCount: 0,
      errorCount: 0,
      windowStart: Date.now(),
    });
  }
  return providerStats.get(providerId)!;
}

function maybeResetWindow(stats: ProviderStats): void {
  const now = Date.now();
  if (now - stats.windowStart > WINDOW_MS) {
    stats.requestCount = 0;
    stats.errorCount = 0;
    stats.failures = 0;
    stats.windowStart = now;
  }
}

export function isAvailable(providerId: number): boolean {
  const stats = getStats(providerId);
  if (stats.state === "closed") return true;
  if (stats.state === "open") {
    if (Date.now() - stats.lastFailureAt > COOLDOWN_MS) {
      stats.state = "half-open";
      return true;
    }
    return false;
  }
  return true;
}

export function recordSuccess(providerId: number, latencyMs: number): void {
  const stats = getStats(providerId);
  maybeResetWindow(stats);
  stats.failures = 0;
  stats.successes += 1;
  stats.requestCount += 1;
  if (stats.state === "half-open") {
    stats.state = "closed";
  }
  stats.latencySamples.push(latencyMs);
  if (stats.latencySamples.length > MAX_LATENCY_SAMPLES) {
    stats.latencySamples.shift();
  }
}

export function recordFailure(providerId: number): void {
  const stats = getStats(providerId);
  maybeResetWindow(stats);
  stats.failures += 1;
  stats.errorCount += 1;
  stats.requestCount += 1;
  stats.lastFailureAt = Date.now();
  if (stats.failures >= FAILURE_THRESHOLD) {
    stats.state = "open";
  }
}

function getP99(samples: number[]): number {
  if (samples.length === 0) return 0;
  const sorted = [...samples].sort((a, b) => a - b);
  const idx = Math.floor(sorted.length * 0.99);
  return sorted[Math.min(idx, sorted.length - 1)];
}

function score(stats: ProviderStats): number {
  const errorRate = stats.requestCount > 0 ? stats.errorCount / stats.requestCount : 0;
  const p99 = getP99(stats.latencySamples);
  return errorRate * 1000 + p99;
}

export function getRankedProviders(providerIds: number[]): number[] {
  return providerIds
    .filter((id) => isAvailable(id))
    .sort((a, b) => score(getStats(a)) - score(getStats(b)));
}

export interface ProviderHealthSnapshot {
  providerId: number;
  state: CircuitState;
  p99LatencyMs: number;
  errorRate: number;
  requestCount: number;
  errorCount: number;
}

export function getAllHealthSnapshots(): Map<number, ProviderHealthSnapshot> {
  const result = new Map<number, ProviderHealthSnapshot>();
  providerStats.forEach((stats, providerId) => {
    result.set(providerId, {
      providerId,
      state: stats.state,
      p99LatencyMs: getP99(stats.latencySamples),
      errorRate: stats.requestCount > 0 ? stats.errorCount / stats.requestCount : 0,
      requestCount: stats.requestCount,
      errorCount: stats.errorCount,
    });
  });
  return result;
}

export function getHealthSnapshot(providerId: number): ProviderHealthSnapshot {
  const stats = getStats(providerId);
  return {
    providerId,
    state: stats.state,
    p99LatencyMs: getP99(stats.latencySamples),
    errorRate: stats.requestCount > 0 ? stats.errorCount / stats.requestCount : 0,
    requestCount: stats.requestCount,
    errorCount: stats.errorCount,
  };
}
