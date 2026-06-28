const PROVIDER_TIMEOUT_MS = 60_000;

export async function callStabilityImageGeneration(
  apiKey: string,
  body: Record<string, unknown>
): Promise<Response> {
  const { model, prompt, n, size, style, ...rest } = body;
  const upstreamBody: Record<string, unknown> = {
    prompt: String(prompt ?? ""),
    samples: n ?? 1,
    style_preset: style ?? "enhance",
    ...rest,
  };

  const cfgScale = (body as any).cfg_scale;
  if (cfgScale !== undefined) upstreamBody.cfg_scale = cfgScale;
  if ((body as any).negative_prompt) upstreamBody.negative_prompt = (body as any).negative_prompt;

  const url = "https://api.stability.ai/v2beta/stable-image/generate/sd3";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    return fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
        "Accept": "application/json",
      },
      body: JSON.stringify(upstreamBody),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export function normalizeStabilityResponse(raw: any): Record<string, unknown> {
  const data: Array<{ url?: string; b64_json?: string }> = [];
  if (raw.artifacts) {
    for (const art of raw.artifacts) {
      data.push({ b64_json: art.base64 });
    }
  } else if (raw.image) {
    data.push({ b64_json: raw.image });
  } else if (raw.data) {
    for (const item of raw.data) {
      data.push({ url: item.url, b64_json: item.b64_json });
    }
  }
  return {
    created: Math.floor(Date.now() / 1000),
    data,
  };
}
