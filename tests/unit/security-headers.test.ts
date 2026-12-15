import { describe, expect, it } from 'vitest'
import { contentSecurityPolicy, securityHeaders, sentryOrigin } from '@/lib/security-headers'

const prod = { NODE_ENV: 'production', NEXT_PUBLIC_SITE_URL: 'https://addisexporter.com' }

describe('content security policy', () => {
  const csp = contentSecurityPolicy(prod)
  const dir = (name: string) => csp.split('; ').find((d) => d.startsWith(`${name} `) || d === name)

  it('only allows the site itself by default', () => {
    expect(dir('default-src')).toBe("default-src 'self'")
  })
  it('never allows eval in production, but does in development', () => {
    expect(dir('script-src')).not.toContain('unsafe-eval')
    expect(contentSecurityPolicy({ NODE_ENV: 'development' })).toContain("'unsafe-eval'")
  })
  it('blocks framing, plugins, foreign base URLs and foreign form targets', () => {
    expect(dir('frame-ancestors')).toBe("frame-ancestors 'none'")
    expect(dir('object-src')).toBe("object-src 'none'")
    expect(dir('base-uri')).toBe("base-uri 'self'")
    expect(dir('form-action')).toBe("form-action 'self'")
  })
  it('allows no remote script host at all', () => {
    expect(dir('script-src')).not.toMatch(/https?:/)
  })
  it('upgrades insecure requests only on an https production site', () => {
    expect(csp).toContain('upgrade-insecure-requests')
    expect(
      contentSecurityPolicy({ NODE_ENV: 'production', NEXT_PUBLIC_SITE_URL: 'http://localhost:3100' }),
    ).not.toContain('upgrade-insecure-requests')
  })
  it('lets the browser report errors to the Sentry host from the DSN, and nowhere else', () => {
    const dsn = 'https://key@o123.ingest.de.sentry.io/456'
    expect(sentryOrigin(dsn)).toBe('https://o123.ingest.de.sentry.io')
    expect(dir('connect-src')).toBe("connect-src 'self'")
    expect(contentSecurityPolicy({ ...prod, NEXT_PUBLIC_SENTRY_DSN: dsn })).toContain(
      "connect-src 'self' https://o123.ingest.de.sentry.io",
    )
  })
  it('ignores a malformed or non-https DSN', () => {
    expect(sentryOrigin('nonsense')).toBeNull()
    expect(sentryOrigin('http://key@host/1')).toBeNull()
    expect(sentryOrigin(undefined)).toBeNull()
  })
})

describe('admin policy', () => {
  it('allows the editor CDN on admin pages only', () => {
    expect(contentSecurityPolicy(prod, 'admin')).toContain('https://cdn.jsdelivr.net')
    expect(contentSecurityPolicy(prod, 'site')).not.toContain('jsdelivr')
    expect(contentSecurityPolicy(prod)).not.toContain('jsdelivr')
  })
  it('keeps every other admin rule as strict as the site', () => {
    const csp = contentSecurityPolicy(prod, 'admin')
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).not.toContain('unsafe-eval')
  })
})

describe('security headers', () => {
  const names = (env: Record<string, string>) => securityHeaders(env).map((h) => h.key)
  it('always sends the basic set', () => {
    for (const k of [
      'Content-Security-Policy',
      'X-Content-Type-Options',
      'X-Frame-Options',
      'Referrer-Policy',
      'Permissions-Policy',
      'Cross-Origin-Opener-Policy',
    ])
      expect(names({})).toContain(k)
  })
  it('sends HSTS only for an https site', () => {
    expect(names(prod)).toContain('Strict-Transport-Security')
    expect(names({ NEXT_PUBLIC_SITE_URL: 'http://localhost:3100' })).not.toContain('Strict-Transport-Security')
  })
  it('switches off camera, microphone and location', () => {
    const v = securityHeaders({}).find((h) => h.key === 'Permissions-Policy')?.value ?? ''
    for (const f of ['camera=()', 'microphone=()', 'geolocation=()']) expect(v).toContain(f)
  })
})
