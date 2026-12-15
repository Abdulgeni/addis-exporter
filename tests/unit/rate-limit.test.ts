import type { Payload } from 'payload'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { allow, bypassesLimits, clientKey, overEarlyLimit } from '@/lib/rate-limit'
import { allowShared, emailKey } from '@/lib/rate-limit-shared'

const h = (o: Record<string, string>) => new Headers(o)

describe('who is calling', () => {
  it('uses the first address in x-forwarded-for', () => {
    expect(clientKey(h({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }), {})).toBe('203.0.113.9')
  })
  it('falls back to x-real-ip and then to "unknown"', () => {
    expect(clientKey(h({ 'x-real-ip': '198.51.100.4' }), {})).toBe('198.51.100.4')
    expect(clientKey(h({}), {})).toBe('unknown')
  })
  it('ignores cf-connecting-ip unless the site says it sits behind Cloudflare', () => {
    const headers = h({ 'cf-connecting-ip': '203.0.113.50', 'x-forwarded-for': '104.16.0.1' })
    expect(clientKey(headers, {})).toBe('104.16.0.1')
    expect(clientKey(headers, { TRUST_CF_CONNECTING_IP: '1' })).toBe('203.0.113.50')
    expect(clientKey(h({ 'x-forwarded-for': '104.16.0.1' }), { TRUST_CF_CONNECTING_IP: '1' })).toBe('104.16.0.1')
  })
})

describe('the bypass token', () => {
  const token = 'a-long-random-test-token-0123456789'
  it('works only with the exact token', () => {
    expect(bypassesLimits(h({ 'x-ratelimit-bypass': token }), { RATE_LIMIT_BYPASS_TOKEN: token })).toBe(true)
    expect(bypassesLimits(h({ 'x-ratelimit-bypass': `${token}x` }), { RATE_LIMIT_BYPASS_TOKEN: token })).toBe(false)
    expect(
      bypassesLimits(h({ 'x-ratelimit-bypass': token.replace('a', 'b') }), { RATE_LIMIT_BYPASS_TOKEN: token }),
    ).toBe(false)
    expect(bypassesLimits(h({}), { RATE_LIMIT_BYPASS_TOKEN: token })).toBe(false)
  })
  it('does nothing when no token is set, or when it is too short to be a secret', () => {
    expect(bypassesLimits(h({ 'x-ratelimit-bypass': 'x' }), {})).toBe(false)
    expect(bypassesLimits(h({ 'x-ratelimit-bypass': '' }), { RATE_LIMIT_BYPASS_TOKEN: '' })).toBe(false)
    expect(bypassesLimits(h({ 'x-ratelimit-bypass': 'short' }), { RATE_LIMIT_BYPASS_TOKEN: 'short' })).toBe(false)
  })
})

describe('email keys', () => {
  it('ignore case and surrounding spaces, so they cannot be dodged', () => {
    expect(emailKey('sr-mail', '  Anna@Example.COM ')).toBe(emailKey('sr-mail', 'anna@example.com'))
    expect(emailKey('sr-mail', 'a@x.test')).not.toBe(emailKey('vr-mail', 'a@x.test'))
  })
})

describe('the per-instance limit', () => {
  it('lets N through per window and then refuses, and recovers after the window', () => {
    const k = `unit-${Math.random()}`
    for (let i = 0; i < 3; i++) expect(allow(k, 3, 1000, 5000)).toBe(true)
    expect(allow(k, 3, 1000, 5500)).toBe(false)
    expect(allow(k, 3, 1000, 6200)).toBe(true)
  })
})

describe('when the database cannot be reached', () => {
  afterEach(() => vi.restoreAllMocks())
  const broken = {
    db: { drizzle: { execute: async () => Promise.reject(new Error('connection refused')) } },
  } as unknown as Payload

  it('keeps serving visitors but still applies the per-instance limit', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const k = `broken-${Math.random()}`
    const results: boolean[] = []
    for (let i = 0; i < 4; i++) results.push(await allowShared(broken, k, 3, 60_000, 1000, 0))
    expect(results).toEqual([true, true, true, false])
    expect(spy).toHaveBeenCalled()
  })
})

describe('the shared decision', () => {
  const counting = (counts: number[]) =>
    ({
      db: { drizzle: { execute: async () => ({ rows: [{ count: String(counts.shift()) }] }) } },
    }) as unknown as Payload
  it('refuses once another instance has pushed the shared count past the limit', async () => {
    const k = `shared-${Math.random()}`
    expect(await allowShared(counting([1]), k, 3, 60_000, 1000, 0)).toBe(true)
    // This instance has seen one request, but the database says the visitor has made four across all instances.
    expect(await allowShared(counting([4]), k, 3, 60_000, 1000, 0)).toBe(false)
  })
})

describe('the early check of a form route', () => {
  const ip = (n: number) => h({ 'x-forwarded-for': `192.0.2.${n}` })
  it('refuses the request after the limit, whatever the request contains', () => {
    const headers = ip(1)
    const answers = Array.from({ length: 7 }, () => overEarlyLimit(headers, 'early-a', 5, 1_000, {}))
    expect(answers).toEqual([false, false, false, false, false, true, true])
  })
  it('keeps a counter apart from the shared check, so one request is not counted twice', () => {
    const headers = ip(2)
    // Five good requests pass the early check and then the shared (per-instance part) check with the same scope.
    for (let i = 0; i < 5; i++) {
      expect(overEarlyLimit(headers, 'early-b', 5, 1_000, {})).toBe(false)
      expect(allow(`early-b:${clientKey(headers, {})}`, 5, 60_000, 1_000)).toBe(true)
    }
    expect(overEarlyLimit(headers, 'early-b', 5, 1_000, {})).toBe(true)
  })
  it('counts each visitor separately and lets a trusted caller through', () => {
    expect(overEarlyLimit(ip(3), 'early-c', 1, 1_000, {})).toBe(false)
    expect(overEarlyLimit(ip(4), 'early-c', 1, 1_000, {})).toBe(false)
    const token = 'a-long-random-test-token-0123456789'
    const env = { RATE_LIMIT_BYPASS_TOKEN: token }
    const trusted = h({ 'x-forwarded-for': '192.0.2.5', 'x-ratelimit-bypass': token })
    for (let i = 0; i < 20; i++) expect(overEarlyLimit(trusted, 'early-c', 1, 1_000, env)).toBe(false)
  })
})
