import { expect, test } from '@playwright/test'

// These tests send a wrong bypass token on purpose, so the real limits apply. Every test uses its own address and
// email, because the counters live in the database and would otherwise carry over from one run to the next.
const run = Math.random().toString(36).slice(2, 8)
const ip = () => `10.77.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`
const asVisitor = (extra: Record<string, string> = {}) => ({
  'x-ratelimit-bypass': 'off',
  'x-forwarded-for': ip(),
  ...extra,
})

const sample = (email: string) => ({
  name: 'Rate Tester',
  email,
  country: 'Germany',
  shippingAddress: '1 Test Street, Berlin',
  consent: true,
  lots: ['TST-1-X'],
})

test('one email address can request at most three times an hour, from any address', async ({ request }) => {
  const email = `rl-${run}-${Date.now()}@example.com`
  const statuses: number[] = []
  for (let i = 0; i < 5; i++) {
    const res = await request.post('/api/sample-requests', { data: sample(email), headers: asVisitor() })
    statuses.push(res.status())
  }
  // The first three get past the limit (the lot does not exist, so they are refused later with 422, not 429).
  expect(statuses.slice(0, 3).every((s) => s !== 429)).toBe(true)
  expect(statuses.slice(3)).toEqual([429, 429])
})

test('the email limit ignores case and spaces', async ({ request }) => {
  const base = `rl-case-${run}-${Date.now()}@example.com`
  for (let i = 0; i < 3; i++) await request.post('/api/sample-requests', { data: sample(base), headers: asVisitor() })
  const res = await request.post('/api/sample-requests', { data: sample(base.toUpperCase()), headers: asVisitor() })
  expect(res.status()).toBe(429)
  expect((await res.json()).error).toBe('tooMany')
})

test('a different email from a fresh address is not affected', async ({ request }) => {
  const res = await request.post('/api/sample-requests', {
    data: sample(`rl-fresh-${run}-${Date.now()}@example.com`),
    headers: asVisitor(),
  })
  expect(res.status()).not.toBe(429)
})

test('one address is limited to thirty calendar downloads a minute, shared through the database', async ({
  request,
}) => {
  const h = asVisitor()
  const token = '0'.repeat(48)
  const statuses: number[] = []
  for (let i = 0; i < 32; i++)
    statuses.push((await request.get(`/api/visit-requests/1/ics?t=${token}`, { headers: h })).status())
  expect(statuses.slice(0, 30).every((s) => s === 404)).toBe(true)
  expect(statuses.slice(30)).toEqual([429, 429])
})

test('a trusted caller with the secret token is never limited', async ({ request }) => {
  const h = { 'x-forwarded-for': ip() } // the configured token is sent by default
  const token = '1'.repeat(48)
  for (let i = 0; i < 35; i++) {
    const res = await request.get(`/api/visit-requests/1/ics?t=${token}`, { headers: h })
    expect(res.status()).toBe(404)
  }
})

test('a wrong token gets no special treatment', async ({ request }) => {
  const h = asVisitor({ 'x-ratelimit-bypass': 'e2e-bypass-token-not-a-secret-0123456780' })
  const token = '2'.repeat(48)
  const last: number[] = []
  for (let i = 0; i < 32; i++)
    last.push((await request.get(`/api/visit-requests/1/ics?t=${token}`, { headers: h })).status())
  expect(last.at(-1)).toBe(429)
})

test.describe('limits count each good request once', () => {
  // The first five good requests from one address must all go through, and the sixth is refused. Counting a request
  // twice (once in the quick check and once in the shared one) would refuse the fourth.
  const body = (n: number) => ({
    name: 'Anna Keller',
    email: `count-once-${Date.now()}-${n}@example.com`,
    country: 'Germany',
    shippingAddress: '1 Test Street, Berlin',
    consent: true,
    lots: ['TST-1-X'],
  })
  test('sample requests', async ({ request }) => {
    const h = {
      'x-ratelimit-bypass': 'off',
      'x-forwarded-for': `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`,
    }
    const codes: number[] = []
    for (let i = 0; i < 6; i++)
      codes.push((await request.post('/api/sample-requests', { data: body(i), headers: h })).status())
    expect(codes.slice(0, 5).includes(429), `codes ${codes}`).toBe(false)
    expect(codes[5]).toBe(429)
  })
})
