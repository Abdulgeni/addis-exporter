// Security headers for every response, built in one place so they can be unit-tested and read by the client's reviewer.
// Used by next.config.ts at build time, so the environment values below are the ones present when the site is built.
type Env = Record<string, string | undefined>
export type Header = { key: string; value: string }

// The host a Sentry DSN reports to, e.g. https://abc@o123.ingest.de.sentry.io/456 -> https://o123.ingest.de.sentry.io
export function sentryOrigin(dsn: string | undefined): string | null {
  if (!dsn) return null
  try {
    const u = new URL(dsn)
    return u.protocol === 'https:' ? u.origin : null
  } catch {
    return null
  }
}

// The admin's JSON and code fields (such as a lot's EUDR polygon) load the Monaco editor from this CDN. Payload gives no
// way to host it ourselves, so this one host is allowed on /admin pages only, which sit behind staff sign-in. The public
// site never allows it.
export const ADMIN_CDN = 'https://cdn.jsdelivr.net'

export function contentSecurityPolicy(env: Env = process.env, area: 'site' | 'admin' = 'site'): string {
  const dev = env.NODE_ENV === 'development'
  const https = (env.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://')
  const sentry = sentryOrigin(env.NEXT_PUBLIC_SENTRY_DSN)
  const cdn = area === 'admin' ? [ADMIN_CDN] : []
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    // Next.js and Payload both write small inline scripts to hydrate a page, so inline scripts must be allowed. Everything
    // else stays locked down: no remote scripts, no eval in production, no plugins, no framing, no foreign form targets.
    'script-src': ["'self'", "'unsafe-inline'", ...cdn, ...(dev ? ["'unsafe-eval'"] : [])],
    'style-src': ["'self'", "'unsafe-inline'", ...cdn],
    'img-src': ["'self'", 'data:', 'blob:'],
    'media-src': ["'self'"],
    'font-src': ["'self'", 'data:', ...cdn],
    'connect-src': ["'self'", ...(sentry ? [sentry] : [])],
    'worker-src': ["'self'", 'blob:'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
    ...(https && !dev ? { 'upgrade-insecure-requests': [] } : {}),
  }
  return Object.entries(directives)
    .map(([k, v]) => (v.length ? `${k} ${v.join(' ')}` : k))
    .join('; ')
}

export function securityHeaders(env: Env = process.env, area: 'site' | 'admin' = 'site'): Header[] {
  const https = (env.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://')
  return [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy(env, area) },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
    },
    // Only when the site itself is served over https; sending it from a plain-http test server would be ignored anyway.
    ...(https ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }] : []),
  ]
}
