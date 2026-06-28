# Artificial Gateway

A universal AI gateway with OpenAI-compatible API, intelligent provider routing, circuit-breaker failover, usage tracking, and a full management dashboard.

```bash
npm install artificial-gateway-sdk
```

---

## Navigation

- **[Getting Started](getting-started.md)** — 5-minute quickstart, installation, first request
- **[SDK Reference](sdk-reference.md)** — Full SDK docs: chat, streaming, images, audio, embeddings, files, moderations
- **[API Reference](api-reference.md)** — OpenAI-compatible REST API endpoints
- **[Dashboard Guide](dashboard-guide.md)** — Management UI: workspaces, API keys, providers, models, billing
- **[Self-Hosting](self-hosting.md)** — Deployment with Docker, environment variables, database setup
- **[Architecture](architecture.md)** — Routing engine, circuit breaker, provider adapters
- **[Design System](design-system.md)** — UI component library and design tokens

---

## Quick Links

| What | Where |
|---|---|
| Chat completion | `POST /v1/chat/completions` |
| List models | `GET /v1/models` |
| Generate images | `POST /v1/images/generations` |
| Transcribe audio | `POST /v1/audio/transcriptions` |
| Text-to-speech | `POST /v1/audio/speech` |
| Create embeddings | `POST /v1/embeddings` |
| Content moderation | `POST /v1/moderations` |
| File management | `GET/POST/DELETE /v1/files` |

---

## Key Features

- **Multi-provider** — Route to OpenAI, Anthropic, Google, xAI, DeepSeek, Mistral, Qwen, Stability AI, ElevenLabs, and more
- **OpenAI-compatible** — Drop-in replacement for the OpenAI SDK. Change `baseURL` and you're done
- **First-party SDK** — Full TypeScript SDK with streaming, tools, structured output, vision, and audio
- **Intelligent routing** — Circuit breaker with automatic failover between providers
- **Usage tracking** — Per-key and per-workspace usage logs with spend limits
- **API key management** — Scoped keys with rate limits, IP allowlists, monthly spend caps
- **Playground** — Built-in chat playground to test any model
- **Self-hostable** — Single Express server with PostgreSQL, ready for production
