import type { InjectionMatch } from "./injection";

let classifier: any = null;
let modelLoading = false;
let loadError: Error | null = null;

async function getClassifier() {
  if (classifier) return classifier;
  if (loadError) throw loadError;
  if (modelLoading) {
    await new Promise<void>((resolve) => {
      const check = () => {
        if (classifier) return resolve();
        if (loadError) throw loadError;
        setTimeout(check, 100);
      };
      check();
    });
    return classifier;
  }

  modelLoading = true;
  try {
    // @ts-ignore - optional dependency, handled gracefully at runtime
    const { pipeline } = await import("@xenova/transformers");
    classifier = await pipeline(
      "text-classification",
      "ProtectAI/deberta-v3-base-prompt-injection",
      { quantized: true }
    );
    return classifier;
  } catch (err) {
    loadError = err instanceof Error ? err : new Error(String(err));
    throw loadError;
  } finally {
    modelLoading = false;
  }
}

export async function scanInjectionML(text: string): Promise<InjectionMatch[]> {
  const matches: InjectionMatch[] = [];

  if (!text || text.length < 10) return matches;

  try {
    const clf = await getClassifier();
    const result = await clf(text);
    const prediction = Array.isArray(result) ? result[0] : result;

    if (prediction && (prediction as any).label === "INJECTION" && (prediction as any).score > 0.85) {
      matches.push({
        patternName: "ml_injection_detection",
        matched: text.length > 120 ? text.slice(0, 120) + "..." : text,
        severity: (prediction as any).score > 0.95 ? "high" : "medium",
        start: 0,
        end: text.length,
      });
    }
  } catch (err) {
    console.error("[injection-ml] scan error:", err);
  }

  return matches;
}

export async function isMLModelAvailable(): Promise<boolean> {
  try {
    const clf = await getClassifier();
    return !!clf;
  } catch {
    return false;
  }
}
