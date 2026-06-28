# Artificial Gateway SDK

Universal AI gateway client for **OpenAI, Anthropic, Google AI, xAI (Grok), DeepSeek, Mistral, Qwen, Stability AI, ElevenLabs**, and more.

```bash
npm install artificial-gateway-sdk
```

---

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

---

## Documentation

Full documentation is in the **[docs/](../docs/README.md)** directory:

- **[Getting Started](../docs/getting-started.md)** — Installation, auth, first request
- **[SDK Reference](../docs/sdk-reference.md)** — Chat, streaming, images, audio, embeddings, files, moderations
- **[API Reference](../docs/api-reference.md)** — OpenAI-compatible REST endpoints
- **[Self-Hosting](../docs/self-hosting.md)** — Deployment, env vars, database

---

## License

MIT
