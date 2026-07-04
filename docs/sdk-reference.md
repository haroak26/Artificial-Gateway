# SDK Reference

## Installation

```bash
npm install artificial-gateway-sdk
```

## Client

```typescript
import { ArtificialGateway } from "artificial-gateway-sdk";

const client = new ArtificialGateway({
  apiKey: "ag_your_key_here",
  baseUrl?: "https://api.artificialgateway.com", // optional, defaults to cloud
});
```

## Namespace Accessors

The client exposes namespaced accessors matching the OpenAI SDK pattern:

```typescript
client.chat.completions.create(...)
client.images.generate(...)
client.audio.transcriptions.create(...)
client.embeddings.create(...)
client.models.list(...)
client.files.create(...)
client.moderations.create(...)
```

---

## Chat Completions

### Non-streaming

```typescript
const reply = await client.chat.completions.create({
  model: "claude-sonnet-4-6",
  messages: [{ role: "user", content: "Explain quantum computing" }],
  max_tokens: 1000,
});
console.log(reply.choices[0].message.content);
```

### Streaming

```typescript
const stream = await client.chat.completions.create({
  model: "gpt-5.4",
  messages: [{ role: "user", content: "Write a poem" }],
  stream: true,
});
for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}
```

### Multimodal (Vision + Audio)

```typescript
// Image understanding
const reply = await client.chat.completions.create({
  model: "gemini-2.5-pro",
  messages: [{
    role: "user",
    content: [
      { type: "text", text: "What's in this image?" },
      { type: "image_url", image_url: { url: "https://example.com/photo.jpg" } },
    ],
  }],
});

// Audio input
const reply = await client.chat.completions.create({
  model: "gpt-5.4",
  messages: [{
    role: "user",
    content: [
      { type: "text", text: "Transcribe this:" },
      { type: "input_audio", input_audio: { data: base64audio, format: "wav" } },
    ],
  }],
});
```

### Tool / Function Calling

```typescript
const reply = await client.chat.completions.create({
  model: "gpt-5.4",
  messages: [{ role: "user", content: "What's the weather in Tokyo?" }],
  tools: [{
    type: "function",
    function: {
      name: "get_weather",
      description: "Get current weather",
      parameters: {
        type: "object",
        properties: {
          location: { type: "string" },
        },
        required: ["location"],
      },
    },
  }],
  tool_choice: "auto",
});
```

### Structured Output

```typescript
const reply = await client.chat.completions.create({
  model: "gpt-5.4",
  messages: [{ role: "user", content: "Extract: John is 30" }],
  response_format: {
    type: "json_schema",
    json_schema: {
      name: "person",
      strict: true,
      schema: {
        type: "object",
        properties: {
          name: { type: "string" },
          age: { type: "number" },
        },
        required: ["name", "age"],
        additionalProperties: false,
      },
    },
  },
});
```

### Feature Tracking

Tag requests with a feature ID for usage breakdown in the dashboard:

```typescript
const reply = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello" }],
  feature_id: "my-feature", // appears in usage logs
});
```

### ChatCompletionParams

| Parameter | Type | Description |
|---|---|---|
| `model` | `string` | Model identifier (e.g. `gpt-4o-mini`, `claude-sonnet-4-6`) |
| `messages` | `ChatMessage[]` | Conversation messages |
| `stream` | `boolean` | Enable streaming |
| `max_tokens` | `number` | Maximum tokens in response |
| `temperature` | `number` | Sampling temperature (0–2) |
| `top_p` | `number` | Nucleus sampling |
| `tools` | `ChatCompletionTool[]` | Function calling tools |
| `tool_choice` | `string \| object` | Tool selection strategy |
| `response_format` | `object` | Structured output schema |
| `feature_id` | `string` | Usage tracking label |
| `stop` | `string \| string[]` | Stop sequences |
| `seed` | `number` | Deterministic sampling |
| `max_completion_tokens` | `number` | Max completion tokens (reasoning models) |

---

## Images

### Generate

```typescript
const images = await client.images.generate({
  model: "dall-e-3",
  prompt: "A cosmic turtle flying through space",
  n: 1,
  size: "1024x1024",
});
console.log(images.data[0].url);
```

### Edit (with mask)

```typescript
const edit = await client.images.edit({
  image: imageFile,
  mask: maskFile,
  prompt: "Add a castle in the background",
});
```

### Variations

```typescript
const variations = await client.images.createVariation({
  image: imageFile,
  n: 3,
});
```

---

## Audio

### Speech-to-Text (Transcription)

```typescript
const transcript = await client.audio.transcriptions.create({
  file: audioFile,
  model: "whisper-1",
  language: "en",
});
console.log(transcript.text);
```

### Translation (to English)

```typescript
const translation = await client.audio.translations.create({
  file: audioFile,
  model: "whisper-1",
});
```

### Text-to-Speech

```typescript
const audioResponse = await client.audio.speech.create({
  model: "tts-1",
  input: "Hello, this is a test.",
  voice: "alloy",
  response_format: "mp3",
});
const blob = await audioResponse.blob();
```

Supports OpenAI TTS and ElevenLabs (pass `elevenlabs: true` or use an `eleven_` model prefix).

---

## Embeddings

```typescript
const embedding = await client.embeddings.create({
  model: "text-embedding-3-small",
  input: "The quick brown fox jumps over the lazy dog",
});
console.log(embedding.data[0].embedding);

// Batch embedding
const batch = await client.embeddings.create({
  model: "text-embedding-3-small",
  input: ["Hello world", "Goodbye world"],
});
```

---

## Models

```typescript
const models = await client.models.list();
console.log(models.map(m => `${m.id} (${m.owned_by})`));
```

---

## Files

```typescript
// Upload
const file = await client.files.create({
  file: fileObject,
  purpose: "assistants",
});

// List
const files = await client.files.list();

// Retrieve
const info = await client.files.retrieve("file-xxx");

// Delete
await client.files.del("file-xxx");

// Download content
const content = await client.files.retrieveContent("file-xxx");
```

---

## Moderations

```typescript
const result = await client.moderations.create({
  input: "I want to hurt someone",
});
console.log(result.results[0].flagged);
```

---

## Client Configuration

| Option | Type | Default | Description |
|---|---|---|---|
| `apiKey` | `string` | required | Your `ag_...` API key |
| `baseUrl` | `string` | `https://api.artificialgateway.com` | Gateway deployment URL |

## Error Handling

All methods throw `ArtificialGatewayError` on failure:

```typescript
import { ArtificialGatewayError } from "artificial-gateway-sdk";

try {
  await client.chat.completions.create({ ... });
} catch (err) {
  if (err instanceof ArtificialGatewayError) {
    console.error(`[${err.status}] ${err.message}`);
  }
}
```

## Supported Models

The gateway routes by model name. The same SDK works with all providers:

| Model | Provider | Capabilities |
|---|---|---|
| `gpt-5.4` | OpenAI | chat, vision, tools, streaming, reasoning |
| `gpt-4o` | OpenAI | chat, vision, tools, streaming |
| `gpt-4o-mini` | OpenAI | chat, vision, tools, streaming |
| `claude-sonnet-4-6` | Anthropic | chat, vision, tools, streaming |
| `claude-3.5-sonnet` | Anthropic | chat, vision, tools, streaming |
| `claude-3-haiku` | Anthropic | chat, vision, tools, streaming |
| `gemini-2.5-pro` | Google | chat, vision, audio, tools, streaming |
| `gemini-2.0-flash` | Google | chat, vision, tools, streaming |
| `grok-4.3` | xAI | chat, vision, tools, streaming |
| `deepseek-v4-flash` | DeepSeek | chat, tools, reasoning |
| `deepseek-chat` | DeepSeek | chat, tools |
| `mistral-large-3` | Mistral | chat, vision, tools |
| `qwen3.7-max` | Qwen | chat, vision, tools, reasoning |
| `dall-e-3` | OpenAI | image generation |
| `whisper-1` | OpenAI | audio STT |
| `tts-1` | OpenAI | audio TTS |
| `text-embedding-3-small` | OpenAI | embeddings |
