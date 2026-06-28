const PROVIDER_TIMEOUT_MS = 60_000;

const VOICE_IDS: Record<string, string> = {
  alloy: "21m00Tcm4TlvDq8ikWAM",
  echo: "MJ6N3sYqB4oIJUNxZoKz",
  fable: "LcfcDJNUP1GQjkzn1xUU",
  onyx: "ODq5zmih8GrVes37Dizd",
  nova: "EXAVITQu4vrRV8Zg7TQz",
  shimmer: "YIqFZ0U6JQpVrKvPZ1sL",
  ash: "pNInz6obpgDQGcFmaJgB",
  coral: "iT5rJvX1PGzYhKp2qL8s",
  sage: "ZQe5CZNOzW8aCvVcXoRp",
};

export async function callElevenLabsTTS(
  apiKey: string,
  voice: string,
  text: string,
  model?: string,
): Promise<Response> {
  const voiceId = VOICE_IDS[voice] || VOICE_IDS.alloy;
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    return fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": apiKey,
        "Accept": "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: model || "eleven_multilingual_v2",
        voice_settings: { stability: 0.3, similarity_boost: 0.75 },
      }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}
