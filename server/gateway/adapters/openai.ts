const PROVIDER_TIMEOUT_MS = 30_000;

const GATEWAY_FIELDS = new Set(["feature_id"]);

export async function callOpenAI(
  baseUrl: string,
  apiKey: string,
  body: Record<string, unknown>,
  isStream: boolean
): Promise<{ response: globalThis.Response; path: string }> {
  const url = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;

  const upstreamBody: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(body)) {
    if (!GATEWAY_FIELDS.has(key)) {
      upstreamBody[key] = val;
    }
  }
  upstreamBody.stream = isStream;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify(upstreamBody),
      signal: controller.signal,
    });
    return { response, path: "/chat/completions" };
  } finally {
    clearTimeout(timer);
  }
}

export function extractOpenAITokens(raw: Record<string, unknown>): { promptTokens: number; completionTokens: number } {
  const usage = raw.usage as any;
  return {
    promptTokens: usage?.prompt_tokens || 0,
    completionTokens: usage?.completion_tokens || 0,
  };
}
