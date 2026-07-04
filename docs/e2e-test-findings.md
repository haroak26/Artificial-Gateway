# E2E Test Findings

**Date:** 2026-07-04
**Target:** Local gateway at `http://localhost:5000`
**Script:** End-to-end test covering auth, API proxy, firewall, and usage tracking.

## Results: 11/12 passed

| # | Test | Result | Notes |
|---|---|---|---|
| 1 | Register account | ✅ | `POST /api/register` creates user and sets session |
| 2 | Create workspace + API key | ✅ | `POST /api/workspaces` returns workspace ID and `sk-ag-...` key |
| 3 | List API keys | ✅ | `GET /api/workspaces/:id/api-keys` returns keys |
| 4 | `/v1/models` via API key | ✅ | Returns 68 models; `mistral-small-latest` is listed |
| 5 | Chat completion `mistral-small-latest` | ✅ | Responds `"Hello"` — proxy routing works |
| 6 | Usage tracking | ✅ | Logged: 1 req, 24 tokens, $0.000014 |
| 7 | Get firewall config | ✅ | `GET /api/workspaces/:id/firewall` accessible |
| 8 | Block `mistral-small-latest` | ✅ | `PUT` firewall to `block_selected` with `blockedModelIds` |
| 9 | Verify mistral blocked | ✅ | Returns 403 `guardrails_blocked` — firewall enforces correctly |
| 10 | `gpt-4.1-mini` still works | ❌ | 401 — upstream OpenAI key is a placeholder (`your_ope************here`) |
| 11 | `/v1/chat/completions` route | ✅ | OpenAI-compatible format, auth via Bearer token |
| 12 | Session auth for management API | ✅ | Register+workspace creation works via session cookie |

## Firewall Behavior

- Default mode is `unknown` (effectively allow-all).
- Setting `modelAccessMode: "block_selected"` with `blockedModelIds: ["mistral-small-latest"]` immediately blocks requests to that model with a `403` + `guardrails_blocked` error type.
- The firewall check runs in `server/middleware/firewall.ts` as part of the request pipeline, after auth and rate-limiting but before provider routing.
- Only the workspace-level firewall affects model access. Per-key `firewallOverride` only controls prompt detection types (injection/PII scanning), not model allow/block lists.

## Model Access Flow

1. Request arrives at `POST /v1/chat/completions` with `model: "mistral-small-latest"`
2. `authV1Request()` authenticates via Bearer API key
3. `handleFirewall()` checks if model is blocked/allowed via workspace `firewallConfigs`
4. If blocked → `403` with `{ error: { type: "guardrails_blocked", message: "..." } }`
5. If allowed → `resolveAndRoute()` selects upstream provider and proxies request

## Domain & Base URL

After the `artificialguy.com` → `artificialgateway.com` fix:

| File | Change |
|---|---|
| `sdk/src/index.ts` | Default `baseUrl` → `https://api.artificialgateway.com` |
| `sdk/package.json` | Email, homepage → `@artificialgateway.com` |
| `docs/*.md` | All references → `artificialgateway.com` / `api.artificialgateway.com/v1` |
| `client/src/pages/Docs.tsx` | Code snippets → `api.artificialgateway.com/v1` |

## Vercel Deployment

Changed `vercel.json` install command from `npm ci` to `npm install` to work around `Exit handler never called` npm crash on Vercel's build environment.
