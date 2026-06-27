/**
 * Returns the base URL for the current Statfolio deployment.
 *
 * We always use `window.location.origin` because:
 * 1. The user views the dashboard from the same host that serves /js/script.js
 * 2. This avoids relying on PUBLIC_URL being set server-side
 * 3. It is always correct regardless of reverse-proxy / CDN configuration
 */
export function usePublicUrl(): string {
  return window.location.origin;
}
