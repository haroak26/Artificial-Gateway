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
  tools?: Array<{
    type: "function";
    function: { name: string; description?: string; parameters: Record<string, unknown> };
  }>;
}

export function toCodeSnippet(apiKey: string, baseUrl: string): string {
  const escapedKey = JSON.stringify(apiKey);
  const escapedUrl = JSON.stringify(baseUrl);

  return `// Artificial Gateway — Universal AI Gateway
// Works with OpenAI, Anthropic, Google, xAI, DeepSeek, Mistral, Qwen, and more.

import { ArtificialGateway } from "artificial-gateway-sdk";

const client = new ArtificialGateway({
  apiKey: ${escapedKey},
  baseUrl: ${escapedUrl},
});

// ── Chat (any provider) ──────────────────────────────────────────────────
const reply = await client.chat.completions.create({
  model: "gpt-5.4",
  messages: [{ role: "user", content: "Hello!" }],
});
console.log(reply.choices[0].message.content);

// ── Streaming ────────────────────────────────────────────────────────────
const stream = await client.chat.completions.create({
  model: "claude-sonnet-4-6",
  messages: [{ role: "user", content: "Write a poem" }],
  stream: true,
});
for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}

// ── Generate Images ──────────────────────────────────────────────────────
const images = await client.images.generate({
  model: "dall-e-3",
  prompt: "A futuristic city at sunset",
  n: 1,
  size: "1024x1024",
});

// ── Audio Transcription ──────────────────────────────────────────────────
const transcript = await client.audio.transcriptions.create({
  file: audioFile,
  model: "whisper-1",
});

// ── Text-to-Speech ───────────────────────────────────────────────────────
const speech = await client.audio.speech.create({
  model: "tts-1",
  input: "Hello from Artificial Gateway",
  voice: "alloy",
});

// ── Embeddings ───────────────────────────────────────────────────────────
const embedding = await client.embeddings.create({
  model: "text-embedding-3-small",
  input: "Some text to embed",
});

// ── List Models ──────────────────────────────────────────────────────────
const models = await client.models.list();
models.forEach(m => console.log(m.id));`;
}

export function toMinimalCodeSnippet(apiKey: string, baseUrl: string): string {
  const escapedKey = JSON.stringify(apiKey);
  const escapedUrl = JSON.stringify(baseUrl);
  return `import { ArtificialGateway } from "artificial-gateway-sdk";

const ag = new ArtificialGateway({ apiKey: ${escapedKey}, baseUrl: ${escapedUrl} });

const reply = await ag.ask("mistral-small-latest", "Hello!");
console.log(reply.choices[0].message.content);`;
}

export function toCurlSnippet(baseUrl: string, apiKey: string): string {
  return `curl ${baseUrl}/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${apiKey}" \\
  -d '{ "model": "mistral-small-latest", "messages": [{"role": "user", "content": "Hello!"}] }'`;
}
