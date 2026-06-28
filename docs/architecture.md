# Architecture

Artificial Gateway is a single Express server with three layers:

```
┌─────────────────────────────────────────────┐
│                  Express Server              │
│  ┌─────────────┐  ┌──────────────────────┐  │
│  │  /v1/* API  │  │  Management API      │  │
│  │  (OpenAI)   │  │  /api/*              │  │
│  └──────┬──────┘  └──────────────────────┘  │
│         │                                    │
│  ┌──────▼────────────────────────────────┐   │
│  │         Gateway Engine                 │   │
│  │  ┌──────────┐  ┌───────────────────┐  │   │
│  │  │ Router   │  │ Circuit Breaker   │  │   │
│  │  └────┬─────┘  └───────────────────┘  │   │
│  │       │                                │   │
│  │  ┌────▼───────────────────────────┐    │   │
│  │  │  Provider Adapters             │    │   │
│  │  │  OpenAI │ Anthropic │ Google   │    │   │
│  │  │  Stability │ ElevenLabs │ ...  │    │   │
│  │  └────────────────────────────────┘    │   │
│  └────────────────────────────────────────┘   │
│                                               │
│  ┌────────────────────┐  ┌────────────────┐   │
│  │  Auth (Passport)   │  │  Storage       │   │
│  │  Local + Google    │  │  Drizzle ORM   │   │
│  └────────────────────┘  │  PostgreSQL    │   │
│                          └────────────────┘   │
└─────────────────────────────────────────────┘
```

## Routing Engine

The router (`server/gateway/router.ts`) handles all chat completion requests:

1. **Model resolution** — Looks up the model name in the database to find all configured providers that support it. Falls back to environment variables for common models.
2. **Provider ranking** — Queries the circuit breaker for health scores and ranks available providers by error rate + latency.
3. **Execution** — Attempts each provider in order. On success, returns the response. On 5xx, tries the next provider. On 4xx, returns the error immediately.
4. **Streaming** — For streaming requests, the gateway normalizes Anthropic SSE events to OpenAI format in real-time.

### Provider Format Adapters

| Format | Adapter | Models |
|---|---|---|
| OpenAI | `adapters/openai.ts` | GPT, Gemini (OpenAI compat), Groq, DeepSeek, xAI, Mistral, Qwen |
| Anthropic | `adapters/anthropic.ts` | Claude series |

The gateway normalizes all responses to the OpenAI chat completions format.

## Circuit Breaker

The health system (`server/gateway/health.ts`) implements a circuit breaker pattern:

- **Closed** — Normal operation. Requests are routed to this provider
- **Open** — Provider is failing. After 5 consecutive failures, the circuit opens and requests are routed elsewhere. Cooldown: 30 seconds
- **Half-open** — After cooldown, a single request is allowed through. If it succeeds, the circuit closes; if it fails, it reopens

### Health Metrics

- Rolling failure count (1-hour window)
- P99 latency (last 100 samples)
- Error rate

## Middleware Security

API key requests pass through three checks (`server/middleware/security.ts`):

1. **Rate limiter** — Per-key RPM limit using 1-minute sliding windows
2. **Spend quota** — Monthly spend cap with 1-hour cached counters
3. **IP allowlist** — Restrict keys to specific source IPs

All three are optional and configured per API key.

## Provider Adapters

### Image Generation

- OpenAI (DALL-E) — Standard OpenAI image API
- Stability AI — Normalized to OpenAI format

### Audio

- OpenAI Whisper (STT/TTS) — Standard OpenAI audio API
- ElevenLabs (TTS) — Converted to ElevenLabs format

### Embeddings / Moderations / Files

All proxied directly to the OpenAI API from the configured OpenAI provider.

## Database

PostgreSQL with Drizzle ORM. Key tables:

- `providers` — Upstream AI provider configs (base URL, API key, enabled)
- `models` — Model definitions linked to providers (model ID, pricing, capabilities)
- `api_keys` — Scoped keys with rate limits, spend caps, IP allowlists
- `usage_logs` — Per-request records (tokens, cost, latency, routing attempts)
- `features` — Feature labels for usage breakdown

## Auth Flows

### Local Auth

Standard username/password with:
- Email verification (magic link)
- 2FA login challenge (email code for unverified emails)
- Password reset flow
- Session-based auth with Express sessions

### OAuth

Google OAuth via Passport.js.

### API Key Auth

Bearer token authentication for the `/v1/*` endpoints. Keys are hashed with SHA-256 and stored as `key_hash` with a `key_prefix` for identification.
