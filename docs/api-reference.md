# API Reference

Artificial Gateway exposes an OpenAI-compatible REST API. If you already use the OpenAI SDK, you only need to change the `baseURL`.

**Base URL:** `https://api.artificialgateway.com/v1` (cloud) or `http://localhost:5000/v1` (self-hosted)

## Authentication

All requests require authentication via the `Authorization` header:

```
Authorization: Bearer ag_your_api_key
```

Or via session cookie (when using the dashboard).

## Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/v1/models` | List available models |
| `POST` | `/v1/chat/completions` | Create chat completion |
| `POST` | `/v1/images/generations` | Generate images |
| `POST` | `/v1/images/edits` | Edit images |
| `POST` | `/v1/images/variations` | Create image variations |
| `POST` | `/v1/audio/transcriptions` | Speech-to-text |
| `POST` | `/v1/audio/translations` | Audio translation |
| `POST` | `/v1/audio/speech` | Text-to-speech |
| `POST` | `/v1/embeddings` | Create embeddings |
| `POST` | `/v1/moderations` | Content moderation |
| `GET` | `/v1/files` | List files |
| `POST` | `/v1/files` | Upload file |
| `GET` | `/v1/files/:id` | Retrieve file |
| `DELETE` | `/v1/files/:id` | Delete file |
| `GET` | `/v1/files/:id/content` | Download file content |

---

## Chat Completions

### `POST /v1/chat/completions`

Creates a model response for a chat conversation. Supports streaming, tools, structured output, vision, and audio.

**Request body:**

```json
{
  "model": "gpt-4o-mini",
  "messages": [
    { "role": "system", "content": "You are a helpful assistant." },
    { "role": "user", "content": "Hello!" }
  ],
  "temperature": 0.7,
  "max_tokens": 1000,
  "stream": false
}
```

**Additional gateway fields:**
- `feature_id` — Tag requests for usage breakdown in the dashboard

**Response:**

```json
{
  "id": "chatcmpl-123",
  "object": "chat.completion",
  "created": 1677652288,
  "model": "gpt-4o-mini",
  "choices": [{
    "index": 0,
    "message": {
      "role": "assistant",
      "content": "Hello! How can I help you today?"
    },
    "finish_reason": "stop"
  }],
  "usage": {
    "prompt_tokens": 9,
    "completion_tokens": 12,
    "total_tokens": 21
  }
}
```

### Streaming

Set `stream: true` to receive server-sent events. Each event is a `data:` line containing a JSON chunk:

```
data: {"id":"...","object":"chat.completion.chunk","choices":[{"delta":{"content":"Hello"}}]}

data: [DONE]
```

---

## Models

### `GET /v1/models`

Returns a list of available models from enabled providers.

**Response:**

```json
{
  "object": "list",
  "data": [{
    "id": "gpt-4o-mini",
    "object": "model",
    "created": 1700000000,
    "owned_by": "artificial-gateway",
    "pricing": { "prompt": 0.00000015, "completion": 0.0000006 },
    "context_length": 128000
  }]
}
```

---

## Images

### `POST /v1/images/generations`

Generate images using DALL-E or Stability AI.

**Request:**

```json
{
  "model": "dall-e-3",
  "prompt": "A cosmic turtle",
  "n": 1,
  "size": "1024x1024"
}
```

### `POST /v1/images/edits`

Edit an image with a mask. Accepts `multipart/form-data`.

### `POST /v1/images/variations`

Create variations of an image. Accepts `multipart/form-data`.

---

## Audio

### `POST /v1/audio/transcriptions`

Transcribe audio to text. Accepts `multipart/form-data`.

**Parameters:** `file`, `model` (default: `whisper-1`), `language`, `response_format`

### `POST /v1/audio/translations`

Translate audio to English text. Accepts `multipart/form-data`.

### `POST /v1/audio/speech`

Generate speech from text.

**Request:**

```json
{
  "model": "tts-1",
  "input": "Hello world",
  "voice": "alloy",
  "response_format": "mp3"
}
```

For ElevenLabs, set `"elevenlabs": true` or use an `eleven_` model prefix.

---

## Embeddings

### `POST /v1/embeddings`

Create text embeddings.

**Request:**

```json
{
  "model": "text-embedding-3-small",
  "input": "The quick brown fox"
}
```

---

## Moderations

### `POST /v1/moderations`

Classify content against safety policies.

**Request:**

```json
{
  "input": "I want to hurt someone"
}
```

---

## Files

Standard OpenAI-compatible file management:

| Method | Path | Description |
|---|---|---|
| `GET` | `/v1/files` | List all files |
| `POST` | `/v1/files` | Upload file (`multipart/form-data`) |
| `GET` | `/v1/files/:id` | Get file metadata |
| `DELETE` | `/v1/files/:id` | Delete file |
| `GET` | `/v1/files/:id/content` | Download file |

---

## Management API

Authenticated endpoints for workspace management (session auth required):

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/workspaces` | List workspaces |
| `POST` | `/api/workspaces` | Create workspace |
| `GET` | `/api/workspaces/:id/api-keys` | List API keys |
| `POST` | `/api/workspaces/:id/api-keys` | Create API key |
| `DELETE` | `/api/workspaces/:id/api-keys/:keyId` | Delete API key |
| `PATCH` | `/api/workspaces/:id/api-keys/:keyId` | Update API key settings |
| `GET` | `/api/providers` | List providers |
| `POST` | `/api/providers` | Add provider |
| `DELETE` | `/api/providers/:id` | Remove provider |
| `GET` | `/api/models` | List all models |
| `POST` | `/api/models` | Add model |
| `GET` | `/api/workspaces/:id/usage` | Usage statistics |
| `GET` | `/api/gateway/providers/health` | Provider health status |
