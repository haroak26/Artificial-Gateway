const PROVIDER_TIMEOUT_MS = 120_000;

export async function callOpenAIAudioTranscription(
  baseUrl: string,
  apiKey: string,
  rawBody: Buffer,
  contentType: string
): Promise<Response> {
  const url = `${baseUrl.replace(/\/+$/, "")}/audio/transcriptions`;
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

export async function callOpenAIAudioTranslation(
  baseUrl: string,
  apiKey: string,
  rawBody: Buffer,
  contentType: string
): Promise<Response> {
  const url = `${baseUrl.replace(/\/+$/, "")}/audio/translations`;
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

export async function callOpenAIAudioSpeech(
  baseUrl: string,
  apiKey: string,
  body: Record<string, unknown>
): Promise<Response> {
  const url = `${baseUrl.replace(/\/+$/, "")}/audio/speech`;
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
