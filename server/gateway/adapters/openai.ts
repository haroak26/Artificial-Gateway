export type OpenAIBody = {
  model: string;
  messages: Array<{ role: string; content: string }>;
  stream?: boolean;
  max_tokens?: number;
  temperature?: number;
  [key: string]: unknown;
};

const PROVIDER_TIMEOUT_MS = 30_000;

export async function callOpenAI(
  baseUrl: string,
  apiKey: string,
  body: OpenAIBody,
  isStream: boolean
): Promise<{ response: Response; path: string }> {
  const url = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: body.model,
        messages: body.messages,
        stream: isStream,
        max_tokens: body.max_tokens,
        temperature: body.temperature,
      }),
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
