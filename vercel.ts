// Vercel configuration — generated at build time.
//
// Architecture: Vercel serves the built SPA (dist/public). API and
// server-side auth requests are reverse-proxied to the Replit backend via
// the BACKEND_URL env var, keeping everything same-origin (no CORS, cookies
// work with sameSite=lax). If BACKEND_URL is unset, only the SPA catch-all
// rewrite is active (single-server mode).
//
// Set on Vercel:
//   BACKEND_URL = https://<your-replit-backend-domain>   (e.g. https://api.yourapp.repl.co)

const BACKEND_URL = (process.env.BACKEND_URL ?? "").replace(/\/$/, "");

// Routes that must reach the Express backend (prefixed first so they win
// over the SPA catch-all below).
const proxyRewrites = BACKEND_URL
  ? [
      { source: "/api/(.*)", destination: `${BACKEND_URL}/api/$1` },
      { source: "/auth/google(.*)", destination: `${BACKEND_URL}/auth/google$1` },
      { source: "/auth/callback(.*)", destination: `${BACKEND_URL}/auth/callback$1` },
      { source: "/.well-known/(.*)", destination: `${BACKEND_URL}/.well-known/$1` },
    ]
  : [];

export const config = {
  framework: "vite",
  buildCommand: "npm run build:client",
  outputDirectory: "dist/public",
  installCommand: "npm install",
  rewrites: [
    ...proxyRewrites,
    // SPA catch-all: any non-proxied path serves the React app.
    { source: "/(.*)", destination: "/index.html" },
  ],
};