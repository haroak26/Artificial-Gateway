const PROVIDER_TIMEOUT_MS = 30_000;

export async function callOpenAIEmbedding(
  baseUrl: string,
  apiKey: string,
  body: Record<string, unknown>
): Promise<Response> {
  const url = `${baseUrl.replace(/\/+$/, "")}/embeddings`;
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
