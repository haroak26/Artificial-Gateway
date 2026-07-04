# Getting Started

## Installation

Install the SDK via npm:

```bash
npm install artificial-gateway-sdk
```

Works with Node.js 18+, and modern browsers (requires `fetch`, `FormData`, `ReadableStream`).

## Quick Start

```typescript
import { ArtificialGateway } from "artificial-gateway-sdk";

const client = new ArtificialGateway({
  apiKey: "ag_your_key_here",
});

const reply = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello!" }],
});

console.log(reply.choices[0].message.content);
```

## Authentication

All requests authenticate via the `Authorization` header:

```
Authorization: Bearer ag_...
```

Generate an API key from the **API Keys** page in the dashboard. Keys are prefixed with `ag_` and are scoped to a workspace.

## Using with the OpenAI SDK

If you already use the official OpenAI SDK, you only need to change the `baseURL`:

```typescript
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://your-deployment.com/v1",
  apiKey: "ag_your_key_here",
});
```

## Base URL

| Environment | Base URL |
|---|---|
| Cloud (app.artificialgateway.com) | `https://app.artificialgateway.com` |
| Self-hosted | `http://localhost:5000` (dev) or your domain |

## Streaming

```typescript
const stream = await client.chat.completions.create({
  model: "claude-sonnet-4-6",
  messages: [{ role: "user", content: "Write a poem" }],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}
```

## Error Handling

```typescript
import { ArtificialGateway, ArtificialGatewayError } from "artificial-gateway-sdk";

try {
  await client.chat.completions.create({ ... });
} catch (err) {
  if (err instanceof ArtificialGatewayError) {
    console.error(`[${err.status}] ${err.message}`);
  }
}
```

## Next Steps

- [SDK Reference](sdk-reference.md) — Full API documentation
- [API Reference](api-reference.md) — Direct HTTP API usage
- [Dashboard Guide](dashboard-guide.md) — Managing your account
