import { storage } from "../storage";

export type SlaConstraintInput = {
  providerId: string;
  providerName: string;
  p50LatencyMs: number;
  p99LatencyMs: number;
  errorRate: number;
  costPerPromptToken: number;
  costPerCompletionToken: number;
};

export type SlaPolicyConfig = {
  id?: string;
  priority: "cost" | "latency" | "reliability" | "balanced";
  constraints: {
    maxP99LatencyMs?: number;
    maxP50LatencyMs?: number;
    maxCostPerPromptToken?: number;
    maxCostPerCompletionToken?: number;
    minReliability?: number;
    preferredProviders?: string[];
    blockedProviders?: string[];
  };
  fallback: "strict" | "relax" | "best_effort";
};

export type SlaResult = {
  selectedProviderId: string | null;
  rankedProviders: Array<{ providerId: string; providerName: string; score: number; constraintsMet: boolean; failedConstraints: string[] }>;
  fallbackApplied: boolean;
  satisfied: boolean;
};

export function evaluateConstraints(provider: SlaConstraintInput, constraints: SlaPolicyConfig["constraints"]): { met: boolean; failed: string[] } {
  const failed: string[] = [];
  if (constraints.maxP99LatencyMs && provider.p99LatencyMs > constraints.maxP99LatencyMs) {
    failed.push(`p99 ${provider.p99LatencyMs}ms > ${constraints.maxP99LatencyMs}ms`);
  }
  if (constraints.maxP50LatencyMs && provider.p50LatencyMs > constraints.maxP50LatencyMs) {
    failed.push(`p50 ${provider.p50LatencyMs}ms > ${constraints.maxP50LatencyMs}ms`);
  }
  if (constraints.maxCostPerPromptToken && provider.costPerPromptToken > constraints.maxCostPerPromptToken) {
    failed.push(`cost/prompt ${provider.costPerPromptToken} > ${constraints.maxCostPerPromptToken}`);
  }
  if (constraints.maxCostPerCompletionToken && provider.costPerCompletionToken > constraints.maxCostPerCompletionToken) {
    failed.push(`cost/completion ${provider.costPerCompletionToken} > ${constraints.maxCostPerCompletionToken}`);
  }
  if (constraints.minReliability !== undefined && (1 - provider.errorRate) < constraints.minReliability) {
    failed.push(`reliability ${(1 - provider.errorRate).toFixed(4)} < ${constraints.minReliability}`);
  }
  if (constraints.blockedProviders?.includes(provider.providerId)) {
    failed.push("provider is blocked");
  }
  return { met: failed.length === 0, failed };
}

function computePriorityScore(provider: SlaConstraintInput, priority: string): number {
  switch (priority) {
    case "cost":
      return provider.costPerPromptToken + provider.costPerCompletionToken;
    case "latency":
      return provider.p50LatencyMs;
    case "reliability":
      return provider.errorRate;
    case "balanced": {
      const cost = (provider.costPerPromptToken + provider.costPerCompletionToken) * 10000;
      const lat = provider.p50LatencyMs / 1000;
      const rel = provider.errorRate * 100;
      return cost * 0.3 + lat * 0.4 + rel * 0.3;
    }
    default:
      return provider.p50LatencyMs;
  }
}

export function applySlaPolicy(
  providers: SlaConstraintInput[],
  policy: SlaPolicyConfig,
  providerNames: Map<string, string>,
): SlaResult {
  let candidates = [...providers];
  let fallbackApplied = false;

  const filterByConstraints = (constraints: SlaPolicyConfig["constraints"]) => {
    return candidates
      .map((p) => ({ provider: p, ...evaluateConstraints(p, constraints) }))
      .map((r) => ({
        providerId: r.provider.providerId,
        providerName: providerNames.get(r.provider.providerId) || r.provider.providerName,
        score: computePriorityScore(r.provider, policy.priority),
        constraintsMet: r.met,
        failedConstraints: r.failed,
      }));
  };

  let results = filterByConstraints(policy.constraints);

  if (results.some((r) => r.constraintsMet)) {
    candidates = candidates.filter((c) => results.find((r) => r.providerId === c.providerId && r.constraintsMet));
  } else if (policy.fallback === "strict") {
    return {
      selectedProviderId: null,
      rankedProviders: results.sort((a, b) => a.score - b.score),
      fallbackApplied: false,
      satisfied: false,
    };
  } else if (policy.fallback === "relax") {
    fallbackApplied = true;
    const relaxed = { ...policy.constraints };
    if (relaxed.maxP99LatencyMs) relaxed.maxP99LatencyMs *= 1.5;
    if (relaxed.maxP50LatencyMs) relaxed.maxP50LatencyMs *= 1.5;
    if (relaxed.minReliability !== undefined) relaxed.minReliability = Math.max(0, relaxed.minReliability - 0.01);
    results = filterByConstraints(relaxed);
    if (!results.some((r) => r.constraintsMet)) {
      candidates = providers;
      results = candidates.map((c) => ({
        providerId: c.providerId,
        providerName: providerNames.get(c.providerId) || c.providerName,
        score: computePriorityScore(c, policy.priority),
        constraintsMet: false,
        failedConstraints: [],
      }));
    }
  }

  const ranked = results.sort((a, b) => a.score - b.score);

  if (policy.constraints.preferredProviders) {
    const preferred = ranked.filter((r) => policy.constraints.preferredProviders!.includes(r.providerId));
    const rest = ranked.filter((r) => !policy.constraints.preferredProviders!.includes(r.providerId));
    ranked.splice(0, ranked.length, ...preferred.sort((a, b) => a.score - b.score), ...rest);
  }

  return {
    selectedProviderId: ranked[0]?.providerId ?? null,
    rankedProviders: ranked,
    fallbackApplied,
    satisfied: ranked.some((r) => r.constraintsMet),
  };
}
