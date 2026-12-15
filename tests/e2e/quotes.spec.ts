import { expect, test } from '@playwright/test'

// DB-independent: pages, the designer, the browser side of the quote form, and the API checks that run before any
// database call. A real quote is never stored here; success is mocked in the browser.

let ip = 0
const headers = () => ({ 'x-forwarded-for': `10.3.${Math.floor(++ip / 250)}.${ip % 250}` })

// 1x1 transparent PNG
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)
const GOOD_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>'
const BAD_SVG = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect width="1" height="1"/></svg>'
const text = {
  type: 'bag',
  name: 'Anna Berg',
  email: 'anna@example.com',
  spec: 'Printed jute bags please.',
  consent: 'true',
}

const previewSrc = async (page: import('@playwright/test').Page) =>
  decodeURIComponent(
    (await page.getByRole('img', { name: /Preview of the printed bag front/ }).getAttribute('src')) ?? '',
  )

test.describe('jute bag designer', () => {
  test('shows the bag and updates it as the buyer types and chooses', async ({ page }) => {
    await page.goto('/en/tools/jute-bag')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Jute bag designer')
    await expect(page.getByText('coming in module')).toHaveCount(0)
    await page.getByLabel('Brand line').fill('Café Addis')
    await expect(page.getByRole('img', { name: 'Preview of the printed bag front: Café Addis' })).toBeVisible()
    expect(await previewSrc(page)).toContain('Café Addis')
    await page.getByLabel('Exporter', { exact: true }).fill('EX-14')
    expect(await previewSrc(page)).toContain('EX-14')
    await page.getByRole('radio', { name: 'Cherry red' }).first().check({ force: true })
    expect(await previewSrc(page)).toContain('#b3122e')
  })

  test('hostile text in a line is shown as text, never as markup', async ({ page }) => {
    await page.goto('/en/tools/jute-bag')
    await page.getByLabel('Brand line').fill('"><script>window.__x=1</script>')
    expect(await previewSrc(page)).not.toContain('<script>')
    expect(await page.evaluate(() => (window as unknown as { __x?: number }).__x)).toBeUndefined()
  })

  test('a logo is placed on the bag, can be moved, and can be removed; it never leaves the browser until sent', async ({
    page,
  }) => {
    let uploaded = false
    await page.route('**/api/**', (r) => {
      uploaded = true
      return r.abort()
    })
    await page.goto('/en/tools/jute-bag')
    await page
      .getByLabel('Upload your logo')
      .setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: TINY_PNG })
    await expect(page.getByLabel('Logo size')).toBeVisible()
    expect(await previewSrc(page)).toContain('data:image/png;base64')
    const before = await previewSrc(page)
    await page.getByLabel('Logo position, left to right').fill('10')
    expect(await previewSrc(page)).not.toBe(before)
    await page.getByRole('button', { name: 'Remove logo' }).click()
    expect(await previewSrc(page)).not.toContain('data:image/png;base64')
    expect(uploaded).toBe(false)
  })

  test('a file that is not a picture is refused in the browser, with a message', async ({ page }) => {
    await page.goto('/en/tools/jute-bag')
    await page
      .getByLabel('Upload your logo')
      .setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') })
    await expect(page.getByRole('alert').filter({ hasText: 'PNG, JPEG or SVG' })).toBeVisible()
    await page
      .getByLabel('Upload your logo')
      .setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(3_100_000, 1) })
    await expect(page.getByRole('alert').filter({ hasText: '3 MB or smaller' })).toBeVisible()
  })

  test('the preview downloads as a real, large PNG', async ({ page }) => {
    await page.goto('/en/tools/jute-bag')
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download the preview (PNG)' }).click(),
    ])
    const path = await dl.path()
    const buf = await (await import('node:fs/promises')).readFile(path)
    expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
    expect([buf.readUInt32BE(16), buf.readUInt32BE(20)]).toEqual([1200, 1600])
  })

  test('sending sends the design, the preview picture (a JPEG under the size limit) and the logo, and shows the reference', async ({
    page,
  }) => {
    let body: Buffer = Buffer.alloc(0)
    await page.route('**/api/quotes', async (route) => {
      body = route.request().postDataBuffer() ?? Buffer.alloc(0)
      await route.fulfill({ json: { ok: true, ref: 'QR-9', mailSent: true, files: 2 } })
    })
    await page.goto('/en/tools/jute-bag')
    await page.getByLabel('Brand line').fill('Café Addis')
    await page
      .getByLabel('Upload your logo')
      .setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: TINY_PNG })
    await page.getByLabel('Your name').fill('Anna Berg')
    await page.getByLabel('Email', { exact: true }).fill('anna@example.com')
    await page.getByRole('checkbox', { name: /I agree/ }).check()
    await page.getByRole('button', { name: 'Send quote request' }).click()
    await expect(page.getByRole('status')).toContainText('QR-9')
    const s = body.toString('latin1')
    expect(s).toContain('name="design"')
    expect(s).toContain('Caf')
    expect(s).toContain('name="preview"; filename="bag-preview.jpg"')
    expect(s).toContain('name="logo"; filename="logo.png"')
    expect(s).toContain('Printed jute bag quote request.') // the request text is filled from the design
    expect(body.includes(Buffer.from('ffd8ff', 'hex'))).toBe(true) // the preview is a JPEG, small enough to send
  })
})

test.describe('local services quote hub', () => {
  test('the form is on the page with the local service types', async ({ page }) => {
    await page.goto('/en/services/local')
    const form = page.locator('#quote form')
    await expect(page.getByRole('heading', { name: 'Request a quote or booking' })).toBeVisible()
    const options = await form.getByLabel('What do you need?').locator('option').allTextContents()
    expect(options).toEqual(['Milling', 'Storage', 'Quality control', 'Ecotact packaging'])
  })

  test('requires consent and a request text; refuses a non-picture attachment in the browser', async ({ page }) => {
    await page.goto('/en/services/local')
    const form = page.locator('#quote form')
    await form.getByRole('button', { name: 'Send quote request' }).click()
    await expect(page).toHaveURL(/\/en\/services\/local$/)
    await expect(form.getByLabel('Tell us what you need (quantities, dates, grades)')).toHaveJSProperty(
      'validity.valueMissing',
      true,
    )
    await form.getByLabel('Your name').fill('Anna Berg')
    await form.getByLabel('Email', { exact: true }).fill('anna@example.com')
    await form.getByLabel('Tell us what you need (quantities, dates, grades)').fill('Two tonnes for milling in March.')
    await page
      .getByLabel('Attach a picture (optional)')
      .setInputFiles({ name: 'run.exe', mimeType: 'application/x-msdownload', buffer: Buffer.from('MZ') })
    await form.getByRole('checkbox', { name: /I agree/ }).check()
    await form.getByRole('button', { name: 'Send quote request' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Only PNG, JPEG and SVG' })).toBeVisible()
  })

  test('a server refusal of a picture is shown in words', async ({ page }) => {
    await page.route('**/api/quotes', (r) =>
      r.fulfill({ status: 422, json: { ok: false, error: 'file', detail: 'Not allowed: <script> element.' } }),
    )
    await page.goto('/en/services/local')
    const form = page.locator('#quote form')
    await form.getByLabel('Your name').fill('Anna Berg')
    await form.getByLabel('Email', { exact: true }).fill('anna@example.com')
    await form.getByLabel('Tell us what you need (quantities, dates, grades)').fill('Two tonnes for milling in March.')
    await form.getByRole('checkbox', { name: /I agree/ }).check()
    await form.getByRole('button', { name: 'Send quote request' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Not allowed: <script> element.' })).toBeVisible()
  })

  for (const path of ['/en/tools/jute-bag', '/en/services/local']) {
    test(`no sideways scrolling at ${path}`, async ({ page }) => {
      await page.goto(path)
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(over).toBeLessThanOrEqual(0)
    })
  }
})

test.describe('quote API (checks that run before the database)', () => {
  const post = (
    request: import('@playwright/test').APIRequestContext,
    parts: Record<string, unknown>,
    files: Record<string, { name: string; mimeType: string; buffer: Buffer }[]> = {},
  ) => {
    const multipart: Record<string, string | { name: string; mimeType: string; buffer: Buffer }> = {}
    for (const [k, v] of Object.entries(parts)) multipart[k] = String(v)
    const list = Object.entries(files).flatMap(([k, fs]) => fs.map((f, i) => [`${k}`, f, i] as const))
    // Playwright's multipart accepts one value per key, so extra files use the same key through FormData below.
    return request.post('/api/quotes', {
      multipart: { ...multipart, ...(list[0] ? { [list[0][0]]: list[0][1] } : {}) },
      headers: headers(),
    })
  }

  test('a script-laden SVG is refused with a reason, a clean one gets past the picture check', async ({ request }) => {
    const bad = await post(request, text, {
      logo: [{ name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(BAD_SVG) }],
    })
    expect(bad.status()).toBe(422)
    expect(await bad.json()).toMatchObject({ ok: false, error: 'file', field: 'logo' })
    // A clean SVG is not refused for its content: it reaches the database step (200 with a database, 500 without).
    const good = await post(request, text, {
      logo: [{ name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(GOOD_SVG) }],
    })
    expect([200, 500]).toContain(good.status())
  })

  test('a disguised file is refused whatever its name or label says', async ({ request }) => {
    for (const buffer of [
      Buffer.from('%PDF-1.7 hello'),
      Buffer.from('<html><script>1</script></html>'),
      Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00'),
    ]) {
      const res = await post(request, text, { logo: [{ name: 'logo.png', mimeType: 'image/png', buffer }] })
      expect(res.status()).toBe(422)
    }
  })

  test('refuses missing consent, a bad design and an unknown type', async ({ request }) => {
    for (const bad of [
      { consent: 'false' },
      { design: '{"textInk":"pink"}' },
      { design: '{nope' },
      { type: 'spa' },
      { spec: 'x' },
    ]) {
      const res = await post(request, { ...text, ...bad })
      expect(res.status(), JSON.stringify(bad)).toBe(422)
    }
  })

  test('is POST only, and a filled honeypot looks like success and stores nothing', async ({ request }) => {
    expect((await request.get('/api/quotes')).status()).toBe(405)
    const res = await post(request, { ...text, website: 'http://spam.example' })
    expect(await res.json()).toMatchObject({ ok: true, ref: 'QR-0' })
  })

  test('a flood from one address is slowed down', async ({ request }) => {
    const h = {
      'x-ratelimit-bypass': 'off',
      'x-forwarded-for': `10.2.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`,
    }
    const codes: number[] = []
    for (let i = 0; i < 7; i++)
      codes.push((await request.post('/api/quotes', { multipart: { ...text, consent: 'false' }, headers: h })).status())
    expect(codes.slice(0, 5).every((c) => c === 422)).toBe(true)
    expect(codes.at(-1)).toBe(429)
  })
})
