import { expect, test } from '@playwright/test'

const header = (headers: Record<string, string>, name: string) => headers[name.toLowerCase()]

test('every page and the admin send the full set of security headers', async ({ request }) => {
  for (const url of ['/en', '/en/portal', '/admin/login', '/api/spec']) {
    const res = await request.get(url, { failOnStatusCode: false })
    const h = res.headers()
    expect(header(h, 'content-security-policy'), url).toContain("default-src 'self'")
    expect(header(h, 'content-security-policy'), url).toContain("frame-ancestors 'none'")
    expect(header(h, 'x-content-type-options'), url).toBe('nosniff')
    expect(header(h, 'x-frame-options'), url).toBe('DENY')
    expect(header(h, 'referrer-policy'), url).toBe('strict-origin-when-cross-origin')
    expect(header(h, 'permissions-policy'), url).toContain('camera=()')
    expect(header(h, 'x-powered-by'), url).toBeUndefined()
  }
})

test('only admin pages may load the editor from the CDN', async ({ request }) => {
  const site = (await request.get('/en')).headers()['content-security-policy']
  const admin = (await request.get('/admin/login')).headers()['content-security-policy']
  expect(site).not.toContain('jsdelivr')
  expect(admin).toContain('https://cdn.jsdelivr.net')
})

test('the policy has no remote script host and no eval in this production build', async ({ request }) => {
  const csp = (await request.get('/en')).headers()['content-security-policy']
  const script = csp.split('; ').find((d) => d.startsWith('script-src')) ?? ''
  expect(script).not.toMatch(/https?:/)
  expect(script).not.toContain('unsafe-eval')
})

// Chrome reports a blocked resource as a console error and a securitypolicyviolation event. Watch for both on pages that
// load scripts, styles, fonts, images, video and blob URLs, including the admin app, which is the heaviest.
async function watchPolicy(page: import('@playwright/test').Page) {
  const seen: string[] = []
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      ;(window as unknown as { __csp: string[] }).__csp ??= []
      ;(window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`)
    })
  })
  page.on('console', (m) => /Content Security Policy|Refused to/i.test(m.text()) && seen.push(m.text()))
  page.on('pageerror', (e) => seen.push(e.message))
  return async () => {
    const events = await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? [])
    return [...seen, ...events]
  }
}

for (const url of ['/en', '/en/coffee', '/en/tools/trace-iq', '/en/tools/jute-bag', '/en/portal', '/admin/login']) {
  test(`no policy violations on ${url}`, async ({ page }) => {
    const report = await watchPolicy(page)
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    expect(await report()).toEqual([])
  })
}

test('the admin sign-in page works under the policy', async ({ page }) => {
  const report = await watchPolicy(page)
  await page.goto('/admin/login', { waitUntil: 'networkidle' })
  await expect(page.locator('input[name="email"], input#field-email').first()).toBeVisible()
  expect(await report()).toEqual([])
})

test('the health check answers 200 and says nothing else', async ({ request }) => {
  const res = await request.get('/api/health')
  expect(res.status()).toBe(200)
  expect(await res.json()).toEqual({ ok: true })
  expect(res.headers()['cache-control']).toContain('no-store')
})

test('old WordPress addresses move permanently to the new pages', async ({ request }) => {
  const about = await request.get('/about-us', { maxRedirects: 0 })
  expect(about.status()).toBe(308)
  expect(about.headers().location).toBe('/en/about')
  const story = await request.get('/empowering-farmers-through-direct-trade-the-story-of-tokuma-coffee-farmers/', {
    maxRedirects: 0,
  })
  expect([301, 308]).toContain(story.status())
})

test('every old WordPress address ends on a working page', async ({ request }) => {
  for (const from of [
    '/',
    '/about-us/',
    '/blog/',
    '/coffee/',
    '/contact-us/',
    '/contact-roza-fashion-beauty/',
    '/international-service/',
    '/local-service/',
    '/empowering-farmers-through-direct-trade-the-story-of-tokuma-coffee-farmers/',
  ]) {
    const res = await request.get(from)
    expect(res.status(), from).toBe(200)
    expect(res.url(), from).toMatch(/\/en(\/|$)/)
  }
})
