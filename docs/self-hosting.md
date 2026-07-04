# Self-Hosting

## Prerequisites

- Node.js 18+
- PostgreSQL 14+

## Quick Start

```bash
git clone https://github.com/artificialgateway/artificial-gateway.git
cd artificial-gateway

# Install dependencies
npm install

# Set up environment
export DATABASE_URL="postgresql://user:pass@localhost:5432/artificial-gateway"
export SESSION_SECRET="your-session-secret"

# Push database schema
npm run db:push

# Start development server
npm run dev
```

The server starts on port 5000 with Express API + Vite HMR.

## Production Build

```bash
npm run build
NODE_ENV=production node dist/index.cjs
```

This produces a single-file bundle at `dist/index.cjs`.

## Environment Variables

### Required

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Express session secret (random 64+ chars) |

### Upstream Provider Keys

Set these to enable models without configuring providers in the dashboard:

| Variable | Provider |
|---|---|
| `UPSTREAM_OPENAI_API_KEY` | OpenAI |
| `UPSTREAM_ANTHROPIC_API_KEY` | Anthropic |
| `UPSTREAM_GEMINI_API_KEY` | Google AI (Gemini) |
| `UPSTREAM_DEEPSEEK_API_KEY` | DeepSeek |
| `UPSTREAM_GROQ_API_KEY` | Groq (Llama, Mixtral) |
| `UPSTREAM_STABILITY_API_KEY` | Stability AI |
| `UPSTREAM_ELEVENLABS_API_KEY` | ElevenLabs |

### Optional

| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | Server port |
| `PUBLIC_URL` | auto-detected | Public-facing base URL |
| `TRUST_PROXY` | `1` | Trust proxy setting (set to `0` if not behind a reverse proxy) |
| `UPSTREAM_OPENAI_BASE_URL` | `https://api.openai.com/v1` | Custom OpenAI-compatible base URL |

### Email (Affiliate/Notification Features)

| Variable | Description |
|---|---|
| `BREVO_API_KEY` | Brevo transactional email |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | SMTP fallback |

### OAuth

| Variable | Description |
|---|---|
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |

### Billing (Optional)

| Variable | Description |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `STRIPE_PRICE_STARTER` | Stripe Price ID for Starter tier |
| `STRIPE_PRICE_PRO` | Stripe Price ID for Pro tier |
| `STRIPE_PRICE_MAX` | Stripe Price ID for Max tier |
| `PADDLE_API_KEY` | Paddle API key |

## Database

The schema uses PostgreSQL with Drizzle ORM. Tables defined in `shared/schema.ts`:

- `users` — User accounts with auth tokens and subscription info
- `workspaces` — Isolated environments for API keys and usage
- `providers` — Upstream AI provider configurations
- `models` — Model definitions linked to providers
- `api_keys` — Scoped API keys with rate limits and IP allowlists
- `usage_logs` — Per-request usage records with token counts and costs
- `features` — Feature flags for usage breakdown
- `conversations` / `messages` — Playground conversation history

### Schema Commands

```bash
npm run db:push   # Push schema changes to database
```

## Docker

A Dockerfile is included at the project root:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY . .
RUN npm ci && npm run build
CMD ["node", "dist/index.cjs"]
```

## Reverse Proxy

When running behind Nginx or a load balancer, ensure:
- `TRUST_PROXY` is set appropriately
- `PUBLIC_URL` is set to the public-facing URL
- WebSocket support is enabled (used for Vite HMR in development)

## Architecture

The app is a single Express server serving:
1. **OpenAI-compatible API** (`/v1/*`) — proxies to upstream providers
2. **Management API** (`/api/*`) — dashboard backend
3. **React SPA** — built with Vite, served statically in production

See [Architecture](architecture.md) for details on the routing engine and circuit breaker.
