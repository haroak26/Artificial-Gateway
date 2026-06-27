# Statfolio

Privacy-first web analytics SaaS (Plausible/Sleek-style). Users embed a single `<script>` snippet; the server collects pageviews, scroll depth, outbound clicks, form submissions, CTA clicks, custom events, and identifies users.

## Architecture

- **Backend**: Express + TypeScript (`server/`)
- **Frontend**: React + Vite + TanStack Query + Wouter (`client/`)
- **Database**: PostgreSQL via Drizzle ORM (`shared/schema.ts`)
- **Auth**: Passport.js (local + Google OAuth)
- **Email**: Brevo (primary) via `server/brevo.ts` with Nodemailer fallback (`SMTP_*` env vars)

## Key Features

- Tracking snippet served at `/js/script.js` — **must use `async`, not `defer`** (document.currentScript is null with defer)
- Snippet auto-detects its origin from `script.src` to set the API base URL, so it works on external domains
- `sendBeacon` with `text/plain` avoids CORS preflight; server parses via `express.text()` middleware
- Email verification, email change verification, and password reset flows all implemented
- Rate limiting on all auth endpoints via `authRateLimiter`
- **Debug dot**: add `data-statfolio-debug` to the `<script>` tag to inject a small status dot in the user's site — pulses green when connected, red on error
- **AI Insight**: Dashboard has an "AI Insight" card that calls `POST /api/workspaces/:id/ai-summary` → GPT-4o-mini generates a 3-4 sentence analytics insight
- **Timestamps are emitted as UTC ISO 8601** (`...Z`) from the server. `server/db.ts` overrides pg type parsers (OID 1114 → append Z, 1184 → as-is) and pins each connection to `SET TIME ZONE 'UTC'`. All `to_char` casts on timestamp columns use `to_char(<col> at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`. Client `parseIsoDate`/`timeAgo` defensively appends `Z` when no timezone marker is present.
- **Server-side custom event API**: `POST /api/public/track` with `{ key, event, metadata? }` — no script needed. Auto-generates visitor/session IDs. Trust level matches the browser tracker (public key only); rate-limited via `collectRateLimiter`.

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string
- `SESSION_SECRET` — Express session secret
- `TRACKER_BASE_URL` — Override for the Statfolio server URL used in tracking snippets (optional, auto-detected if not set)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — SMTP fallback email (optional; logs links to console if neither Brevo nor SMTP is set)
- `BREVO_API_KEY` — Brevo transactional email API key (primary email provider)
- `BREVO_CONTACTS_LIST_ID` — Brevo list ID for all registered users
- `BREVO_NEWSLETTER_LIST_ID` — Brevo list ID for marketing/newsletter emails
- `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME` — Verified Brevo sender details
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — Google OAuth (optional)
- `STRIPE_SECRET_KEY` — Stripe billing (required for paid plans)
- `STRIPE_WEBHOOK_SECRET` — Stripe webhook signing secret (required for plan sync)
- `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_MAX` — Stripe Price IDs for the three tiers
- `PADDLE_API_KEY` — Paddle billing (optional)

## Database Schema

See `shared/schema.ts`. Key tables:
- `users` — auth, email verification, email change, password reset tokens
- `workspaces` — per-website analytics sites
- `sessions` — visitor sessions
- `events` — all tracked events (pageview, scroll_depth, cta_click, form_submit, outbound_click, custom, conversion)
- `api_integrations` — Stripe/Paddle/LemonSqueezy keys per user
- `goals` / `goal_parameters` / `goal_api_keys` — goal tracking with API keys

## Important Notes

- **All snippets MUST use `async` not `defer`** — this is critical for `document.currentScript` to work
- Dashboard uses `mx-auto max-w-4xl space-y-4` layout
- Main analytics card is one unified card: metrics row (horizontal with vertical dividers, no icons) → graph → range selector tabs (7d/30d/90d) at card bottom
- InsightBlock: colored tab header + colored panel + inner white card with neutral shadow (blue shadow removed)
- DataRow: DataFast-style with right-aligned colored progress bars per source type
- Live visitors removed from dashboard main view (still available in Views.tsx and LiveVisitorsCard export)
- Cards use `bg-background` (not `bg-white`) for dark mode compatibility
- `SafeUser` type omits all sensitive fields: password, tokens, expiry dates, reset tokens
- `/api/me` strips: password, emailVerificationToken, emailVerificationExpiry, pendingEmailToken, pendingEmailExpiry, passwordResetToken, passwordResetExpiry

## Running

```bash
npm run dev       # Start development server (Express + Vite on port 5000)
npm run db:push   # Sync schema to database
```
