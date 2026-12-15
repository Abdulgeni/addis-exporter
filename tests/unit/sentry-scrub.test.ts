import { describe, expect, it } from 'vitest'
import { scrubEvent, scrubText, scrubUrl, sentryOptions } from '@/lib/sentry-scrub'

const SECRET = 'a'.repeat(40)

describe('text', () => {
  it('hides email addresses and anything after the word token, password or cookie', () => {
    expect(scrubText('failed for anna.keller@example.com')).toBe('failed for [email]')
    expect(scrubText('bad token: abc123')).toContain('[removed]')
    expect(scrubText('password=hunter2hunter2')).toBe('password=[removed]')
    expect(scrubText(`reset ${SECRET}`)).toBe('reset [removed]')
  })
  it('leaves ordinary messages alone', () => {
    expect(scrubText('Cannot read properties of undefined (reading "lots")')).toBe(
      'Cannot read properties of undefined (reading "lots")',
    )
  })
})

describe('addresses', () => {
  it('removes secrets in the query string and the whole fragment', () => {
    expect(scrubUrl('https://x.test/en/portal/reset#token=abc')).toBe('https://x.test/en/portal/reset')
    expect(scrubUrl('https://x.test/api/ics?t=0123&lang=en')).toBe('https://x.test/api/ics?t=[removed]&lang=en')
    expect(scrubUrl('https://x.test/a?key=k&b=2')).toBe('https://x.test/a?key=[removed]&b=2')
  })
})

describe('a whole event', () => {
  const event = {
    event_id: 'e1',
    message: 'Quote failed for buyer@example.com',
    user: { email: 'buyer@example.com', ip_address: '203.0.113.5', id: '7' },
    request: {
      url: 'https://x.test/api/visit-requests/1/ics?t=deadbeef',
      query_string: 't=deadbeef',
      cookies: { 'payload-token': 'JWT' },
      data: { name: 'Anna', email: 'anna@example.com', shippingAddress: '1 Test Street' },
      headers: {
        Cookie: 'payload-token=JWT',
        Authorization: 'JWT abc',
        'X-Forwarded-For': '203.0.113.5',
        'x-ratelimit-bypass': 'secret-bypass-token',
        'User-Agent': 'Mozilla/5.0',
      },
    },
    contexts: { request: { url: 'x' }, runtime: { name: 'node' } },
    exception: {
      values: [{ type: 'Error', value: 'boom for anna@example.com', stacktrace: { frames: [{ filename: 'a.js' }] } }],
    },
    breadcrumbs: [
      {
        message: 'POST /api/users/forgot-password for anna@example.com',
        data: { url: 'https://x.test/p?token=abc#frag' },
      },
    ],
    tags: { route: '/api/x' },
  }
  const clean = scrubEvent(event)
  const text = JSON.stringify(clean)

  it('removes the person, the cookies, the request body and the secret headers', () => {
    expect(clean).not.toHaveProperty('user')
    expect(clean.request).not.toHaveProperty('cookies')
    expect(clean.request).not.toHaveProperty('data')
    expect(clean.contexts).not.toHaveProperty('request')
    const headers = Object.keys(clean.request.headers).map((h) => h.toLowerCase())
    expect(headers).toEqual(['user-agent'])
  })
  it('leaves no email address, address, token or cookie value anywhere in the event', () => {
    for (const leak of [
      'buyer@example.com',
      'anna@example.com',
      '203.0.113.5',
      'deadbeef',
      'payload-token=JWT',
      'abc#frag',
      'Test Street',
    ])
      expect(text, leak).not.toContain(leak)
  })
  it('keeps what an engineer needs to fix the bug', () => {
    expect(clean.exception.values[0].type).toBe('Error')
    expect(clean.exception.values[0].stacktrace.frames[0].filename).toBe('a.js')
    expect(clean.contexts.runtime).toEqual({ name: 'node' })
    expect(clean.tags.route).toBe('/api/x')
    expect(clean.request.url).toContain('/api/visit-requests/1/ics')
  })
  it('does not change the event it was given', () => {
    expect(event.user.email).toBe('buyer@example.com')
    expect(event.request.data.email).toBe('anna@example.com')
  })
  it('never throws: an unreadable event becomes a bare one', () => {
    const circular: Record<string, unknown> = { event_id: 'e2', fn: () => 1 }
    circular.self = circular
    expect(() => scrubEvent(circular)).not.toThrow()
    expect(JSON.stringify(scrubEvent(circular))).not.toContain('self')
  })
})

describe('options', () => {
  it('turns personal data off and defaults to one in ten traces', () => {
    const o = sentryOptions({})
    expect(o.sendDefaultPii).toBe(false)
    expect(o.tracesSampleRate).toBe(0.1)
  })
  it('uses the Vercel environment and commit, and ignores a rate outside 0 to 1', () => {
    const o = sentryOptions({ VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_SHA: 'abc', SENTRY_TRACES_SAMPLE_RATE: '5' })
    expect(o).toMatchObject({ environment: 'production', release: 'abc', tracesSampleRate: 0.1 })
    expect(sentryOptions({ SENTRY_TRACES_SAMPLE_RATE: '0.5' }).tracesSampleRate).toBe(0.5)
    expect(sentryOptions({ SENTRY_TRACES_SAMPLE_RATE: '0' }).tracesSampleRate).toBe(0)
  })
})
