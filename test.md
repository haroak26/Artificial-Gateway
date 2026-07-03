# Artificial Gateway API Test

**Date:** 2026-07-03
**Base URL:** `https://038358b0-ba1e-4116-a3af-3bc32297b417-00-3o7yongmunx4c.worf.replit.dev`
**Model tested:** `mistral-small-latest`

---

## Setup

### 1. Create Account

```bash
curl -X POST https://038358b0-ba1e-4116-a3af-3bc32297b417-00-3o7yongmunx4c.worf.replit.dev/api/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"testuser@example.com","password":"yourpassword123!"}'
```

### 2. Create Workspace & Get API Key

After registering, create a workspace which returns a default API key:

```bash
curl -X POST https://038358b0-ba1e-4116-a3af-3bc32297b417-00-3o7yongmunx4c.worf.replit.dev/api/workspaces \
  -H "Content-Type: application/json" \
  -H "Cookie: connect.sid=..." \
  -d '{"name":"My Workspace"}'
```

The response includes an `apiKey` field with a key prefixed `sk-ag-`.

---

## User-Facing SDK Code

### Non-Streaming Chat

```typescript
import { ArtificialGateway } from "artificial-gateway";

const client = new ArtificialGateway({
  apiKey: "sk-ag-a3aaa39b0a0c0b114d77ab4093c6f474382eb1f7e5837686853182a269e74a95",
  baseUrl: "https://038358b0-ba1e-4116-a3af-3bc32297b417-00-3o7yongmunx4c.worf.replit.dev",
});

const reply = await client.chat.completions.create({
  model: "mistral-small-latest",
  messages: [{ role: "user", content: "Say hello in one word" }],
  max_tokens: 50,
});

console.log(reply.choices[0].message.content);
// => "Hi"
```

### Streaming Chat

```typescript
import { ArtificialGateway } from "artificial-gateway";

const client = new ArtificialGateway({
  apiKey: "sk-ag-a3aaa39b0a0c0b114d77ab4093c6f474382eb1f7e5837686853182a269e74a95",
  baseUrl: "https://038358b0-ba1e-4116-a3af-3bc32297b417-00-3o7yongmunx4c.worf.replit.dev",
});

const stream = await client.chat.completions.create({
  model: "mistral-small-latest",
  messages: [{ role: "user", content: "Count to 3" }],
  max_tokens: 100,
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}
// => "1, 2, 3"
```

---

## Test Results

| Test | Result |
|------|--------|
| List models (68 total) | ✅ `mistral-small-latest` listed |
| Non-streaming chat with `mistral-small-latest` | ✅ Response: `"Hi"` |
| Streaming chat with `mistral-small-latest` | ✅ Output: `"1, 2, 3"` |
| Usage tracking | ✅ `prompt_tokens: 20, completion_tokens: 2, total_tokens: 22` |
| API key auth (Bearer `sk-ag-*`) | ✅ Works with `ArtificialGateway` SDK |

### Models available (Mistral)

- `mistral-large-latest`
- `mistral-small-latest`
- `open-mistral-nemo`
- `mistral-embed`

---

## Notes

- The SDK automatically sends `Authorization: Bearer <apiKey>` header with every request.
- The `baseUrl` must point to the Artificial Gateway instance (no `/v1` suffix — the SDK appends it).
- Workspace default API keys (`sk-ag-*`) use JWT-based authentication.
