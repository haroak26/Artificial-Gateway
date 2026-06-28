const PROVIDER_TIMEOUT_MS = 60_000;

export async function callOpenAIImageGeneration(
  baseUrl: string,
  apiKey: string,
  body: Record<string, unknown>
): Promise<Response> {
  const url = `${baseUrl.replace(/\/+$/, "")}/images/generations`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function callOpenAIImageEdit(
  baseUrl: string,
  apiKey: string,
  rawBody: Buffer,
  contentType: string
): Promise<Response> {
  const url = `${baseUrl.replace(/\/+$/, "")}/images/edits`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": contentType, "Authorization": `Bearer ${apiKey}` },
      body: rawBody,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function callOpenAIImageVariation(
  baseUrl: string,
  apiKey: string,
  rawBody: Buffer,
  contentType: string
): Promise<Response> {
  const url = `${baseUrl.replace(/\/+$/, "")}/images/variations`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": contentType, "Authorization": `Bearer ${apiKey}` },
      body: rawBody,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}
