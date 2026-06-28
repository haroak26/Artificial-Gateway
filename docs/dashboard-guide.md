# Dashboard Guide

The Artificial Gateway dashboard is a React SPA for managing your gateway instance.

## Pages

### Dashboard

Overview of usage metrics across your workspace: request volume, token counts, cost breakdown, and recent activity.

### Playground

Test any model interactively. Supports streaming responses, tool calls, and multimodal inputs. Conversations are persisted and can be revisited.

### API Keys

Create and manage API keys for your workspace. Each key supports:

- **Rate limiting** — Set max requests per minute
- **Monthly spend caps** — Automatic cutoff when spending limit is reached
- **IP allowlisting** — Restrict keys to specific IP addresses

Keys are shown once at creation (prefix `ag_...`). Store them securely.

### Providers

Configure upstream AI providers. Each provider requires:
- **Name** — Unique identifier (e.g. `openai`, `anthropic`)
- **Display name** — Human-readable label
- **Base URL** — API endpoint
- **API key** — Provider authentication key

Toggle providers on/off without deleting them.

### Models

Manage model definitions linked to providers:

- **Model ID** — The identifier used in API requests (e.g. `gpt-4o-mini`)
- **Display name** — Human-readable label
- **Context length** — Max tokens the model supports
- **Pricing** — Per-token cost for prompt and completion
- **Featured** — Show on landing page
- **Enabled** — Available for API requests

### Usage

Visual breakdown of API usage over time:
- Request volume by model
- Token consumption (prompt vs completion)
- Cost tracking per workspace
- Filter by date range (1–365 days)

### Gateway Health

Real-time provider health monitoring:

| Metric | Description |
|---|---|
| Circuit state | `closed` (healthy), `open` (failing), `half-open` (recovering) |
| P99 latency | 99th percentile response time |
| Error rate | Percentage of failed requests |
| Request count | Total requests in current window |

The circuit breaker automatically routes around failing providers.

### Billing

View and manage subscription plans:
- **Free** — 10,000 requests/month
- **Starter** — 100,000 requests/month ($10/mo)
- **Pro** — 1,000,000 requests/month ($30/mo)
- **Max** — 10,000,000 requests/month ($100/mo)

### Team

Manage workspace collaborators (if enabled).

### Settings

Account settings: profile, password change, email preferences.

### Analytics

Track custom events with the server-side tracking API (separate from AI usage).

## Workspaces

Workspaces provide isolation between different projects or environments. Each workspace has its own:
- API keys
- Usage logs
- Features/analytics
- Team members

Create multiple workspaces from the workspace switcher in the sidebar.
