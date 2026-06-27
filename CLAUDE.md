# CLAUDE.md

This file provides guidance to Claude Code when working with code in this repository.

## Commands

```bash
npm run dev       # Start dev server (Express + Vite HMR, port 5000)
npm run build     # Production build via script/build.ts
npm run check     # TypeScript type check
npm run db:push   # Push Drizzle schema changes to PostgreSQL
```

## Architecture

Full-stack TypeScript monorepo with a single Express server serving both an OpenAI-compatible proxy API and the Vite-built React SPA.

- **`server/`** — Express app. Entry: `server/index.ts`. Routes are in `server/routes.ts` (auth, management API, and OpenAI-compatible `/v1/chat/completions` proxy). Database access via `server/storage.ts` which wraps Drizzle ORM. `server/db.ts` configures the PostgreSQL connection.
- **`client/src/`** — React + Wouter SPA. Entry: `client/src/main.tsx`. Routing in `client/src/App.tsx`. All authenticated pages are wrapped in `<ProtectedRoute>` and rendered inside `<AppLayout>` (the sidebar shell). Data fetching uses TanStack Query.
- **`shared/`** — Drizzle schema (`shared/schema.ts`) and Zod validation shared between server and client.
- **`script/build.ts`** — Custom esbuild script that bundles the server to `dist/index.cjs` and copies the Vite client build.

## LLM Gateway API

The app provides an OpenAI-compatible API at:
- `POST /v1/chat/completions` — Proxy to upstream providers
- `GET /v1/models` — List available models

Authentication via `Authorization: Bearer ag_...` or session cookies.

## Frontend patterns

**Layout**: Authenticated pages use `<AppLayout>` which renders a 232px fixed sidebar on desktop and a slide-in drawer on mobile. Pages live under `client/src/pages/`. The main content area uses `page-enter` animation.

**Styling**: Tailwind CSS with square borders (`--radius: 0`). Font is Inter (body) and JetBrains Mono (code).

**WorkspaceContext** (`client/src/contexts/workspace-context.tsx`): Provides `workspaces`, `activeWorkspace`, and `setActiveWorkspaceId`. All dashboard pages read `activeWorkspace` from this context.

## Database

Schema in `shared/schema.ts` and `shared/models/chat.ts`. Key tables: `users`, `workspaces`, `providers`, `models`, `api_keys`, `usage_logs`, `conversations`, `messages`.
