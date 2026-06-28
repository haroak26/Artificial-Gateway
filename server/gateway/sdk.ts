export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatCompletionParams {
  model: string;
  messages: ChatMessage[];
  stream?: boolean;
  max_tokens?: number;
  temperature?: number;
}

export interface ChatCompletionChunk {
  id: string;
  object: "chat.completion.chunk";
  created: number;
  model: string;
  choices: Array<{
    index: number;
    delta: { role?: string; content?: string };
    finish_reason?: string | null;
  }>;
}

export interface ChatCompletion {
  id: string;
  object: "chat.completion";
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: { role: string; content: string };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

async function* streamChunks(body: ReadableStream<Uint8Array>): AsyncIterable<ChatCompletionChunk> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6).trim();
        if (data === "[DONE]") return;
        try {
          yield JSON.parse(data) as ChatCompletionChunk;
        } catch {}
      }
    }
  }
}

export class ArtificialGatewayClient {
  private apiKey: string;
  private baseUrl: string;

  constructor({ apiKey, baseUrl }: { apiKey: string; baseUrl: string }) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  async createChatCompletion(params: ChatCompletionParams & { stream: true }): Promise<AsyncIterable<ChatCompletionChunk>>;
  async createChatCompletion(params: ChatCompletionParams & { stream?: false }): Promise<ChatCompletion>;
  async createChatCompletion(params: ChatCompletionParams): Promise<ChatCompletion | AsyncIterable<ChatCompletionChunk>>;
  async createChatCompletion(params: ChatCompletionParams): Promise<ChatCompletion | AsyncIterable<ChatCompletionChunk>> {
    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error((err as any)?.error?.message || `HTTP ${response.status}`);
    }

    if (params.stream) {
      const body = response.body;
      if (!body) throw new Error("No response body");
      return streamChunks(body);
    }

    return response.json() as Promise<ChatCompletion>;
  }

  readonly chat = {
    completions: {
      create: (params: ChatCompletionParams): Promise<ChatCompletion | AsyncIterable<ChatCompletionChunk>> => {
        return this.createChatCompletion(params as any);
      },
    },
  };
}

export function toCodeSnippet(apiKey: string, baseUrl: string): string {
  return `// Artificial Gateway — SDK Quick Start
// Paste this snippet into your project. No npm install needed.

// ── Minimal SDK client (copy once, use everywhere) ─────────────────────────
class ArtificialGatewayClient {
  #apiKey; #baseUrl;
  constructor({ apiKey, baseUrl }) {
    this.#apiKey = apiKey;
    this.#baseUrl = baseUrl.replace(/\\/+$/, "");
  }
  get chat() {
    return {
      completions: {
        create: (params) => this.#request(params),
      },
    };
  }
  async #request(params) {
    const res = await fetch(\`\${this.#baseUrl}/v1/chat/completions\`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: \`Bearer \${this.#apiKey}\`,
      },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || \`HTTP \${res.status}\`);
    }
    if (params.stream) return res.body; // ReadableStream of SSE chunks
    return res.json();
  }
}

// ── Usage ──────────────────────────────────────────────────────────────────
const client = new ArtificialGatewayClient({
  apiKey: ${JSON.stringify(apiKey)},
  baseUrl: ${JSON.stringify(baseUrl)},
});

// Non-streaming
const completion = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello!" }],
});
console.log(completion.choices[0].message.content);

// Streaming
const stream = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello!" }],
  stream: true,
});
const reader = stream.getReader();
const decoder = new TextDecoder();
let buf = "";
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  buf += decoder.decode(value, { stream: true });
  const lines = buf.split("\\n");
  buf = lines.pop() ?? "";
  for (const line of lines) {
    if (!line.startsWith("data: ") || line.includes("[DONE]")) continue;
    const chunk = JSON.parse(line.slice(6));
    process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
  }
}`;
}
