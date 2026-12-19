import { expect, test } from '@playwright/test'

// These tests must pass with or without a database behind the site (CI has none; the verify command may use Neon).
// Anything that needs real lots skips itself when the list is empty, and nothing here writes a real request.

const BOX_KEY = 'addis-sample-box-v1'
const lot = (n: number) => ({ lotId: `TST-${n}-X`, name: `Test lot ${n}`, process: 'Natural' })
let ip = 0
const headers = () => ({ 'x-forwarded-for': `10.9.${Math.floor(++ip / 250)}.${ip % 250}` })

test.describe('offer list', () => {
  test('filters in the address are shown in the form, so a shared link opens as sent', async ({ page }) => {
    await page.goto('/en/coffee?process=Natural,Honey&minScore=86&sampleOnly=1&sort=name')
    await expect(page.getByRole('checkbox', { name: 'Natural' })).toBeChecked()
    await expect(page.getByRole('checkbox', { name: 'Honey' })).toBeChecked()
    await expect(page.getByRole('checkbox', { name: 'Washed' })).not.toBeChecked()
    await expect(page.getByRole('checkbox', { name: 'Samples available' })).toBeChecked()
    await expect(page.getByLabel('Minimum score')).toHaveValue('86')
    await expect(page.getByLabel('Sort by')).toHaveValue('name')
  })

  test('garbage in the address still opens the page', async ({ page }) => {
    const res = await page.goto('/en/coffee?process=%3Cscript%3E&minScore=abc&sort=drop&status=%27')
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('checkbox', { name: 'Natural' })).not.toBeChecked()
  })

  test('the filters apply themselves and the result can still be shared as a link', async ({ page }) => {
    await page.goto('/en/coffee')
    await page.getByRole('checkbox', { name: 'Washed' }).check()
    // no button to press: the choice applies on its own and the address bar carries it
    await expect(page).toHaveURL(/process=Washed/)
    await page.reload()
    await expect(page.getByRole('checkbox', { name: 'Washed' })).toBeChecked()
  })

  test('a lot card shows the producer-set price on Tokuma lots and the Illustrative badge', async ({ page }) => {
    await page.goto('/en/coffee')
    const cards = page.locator('article')
    test.skip((await cards.count()) === 0, 'no lots in this database')
    const tokuma = cards.filter({ hasText: 'Producer is exporter of record' }).first()
    await expect(tokuma).toContainText('Set by producer · price on request')
    await expect(cards.first()).toContainText('Illustrative')
  })

  test('passport: unknown lot is a real 404, and so is a malformed id', async ({ page }) => {
    expect((await page.goto('/en/coffee/NOPE-123'))?.status()).toBe(404)
    expect((await page.goto('/en/coffee/%3Cscript%3E'))?.status()).toBe(404)
  })

  test('passport and PDF of a real lot (skipped when there is none)', async ({ page, request }) => {
    await page.goto('/en/coffee')
    const link = page.locator('article a[href*="/coffee/"]').first()
    test.skip((await link.count()) === 0, 'no lots in this database')
    await link.click()
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.getByText('Flavour profile')).toBeVisible()
    await expect(page.getByRole('img', { name: /Flavour profile radar/ })).toBeVisible()
    const pdfHref = await page.getByRole('link', { name: /spec sheet/i }).getAttribute('href')
    const res = await request.get(pdfHref as string)
    expect(res.status()).toBe(200)
    expect(res.headers()['content-type']).toBe('application/pdf')
    expect((await res.body()).subarray(0, 5).toString()).toBe('%PDF-')
  })

  test('PDF route refuses malformed ids and unknown lots', async ({ request }) => {
    expect((await request.get('/api/spec/NOPE-123')).status()).toBe(404)
    expect((await request.get('/api/spec/%3Cscript%3E')).status()).toBe(404)
  })

  test('compare: no lots chosen shows guidance; the address can be shared', async ({ page }) => {
    await page.goto('/en/coffee/compare')
    await expect(page.getByText('Choose two or three lots')).toBeVisible()
    await page.goto('/en/coffee/compare?lots=NOPE-123,NOPE-124')
    await expect(page.getByText('Choose two or three lots')).toBeVisible()
  })
})

test.describe('sample box', () => {
  test('an empty box says so and points to the offer list', async ({ page }) => {
    await page.goto('/en/sample-box')
    await expect(page.getByText('Your sample box is empty')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Browse the offer list' })).toBeVisible()
  })

  test('the box keeps its items across pages and never holds more than five', async ({ page }) => {
    // Seed once only: an init script runs again on reload and would undo the removal under test.
    await page.addInitScript(
      ([k, v]) => {
        if (!window.localStorage.getItem(k)) window.localStorage.setItem(k, v)
      },
      [BOX_KEY, JSON.stringify([1, 2, 3, 4, 5, 6, 7].map(lot))],
    )
    await page.goto('/en/sample-box')
    await expect(page.getByText('5 of 5 samples')).toBeVisible()
    await expect(page.locator('section ul li')).toHaveCount(5)
    await page.getByRole('button', { name: 'Remove TST-1-X' }).click()
    await expect(page.getByText('4 of 5 samples')).toBeVisible()
    await page.reload()
    await expect(page.getByText('4 of 5 samples')).toBeVisible()
  })

  test('a broken stored box is ignored, not a crash', async ({ page }) => {
    await page.addInitScript((k) => window.localStorage.setItem(k, '{{not json'), BOX_KEY)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/en/sample-box')
    await expect(page.getByText('Your sample box is empty')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('the form needs consent, shows the courier note, and the success message appears (request mocked)', async ({
    page,
  }) => {
    await page.addInitScript(([k, v]) => window.localStorage.setItem(k, v), [BOX_KEY, JSON.stringify([lot(1)])])
    await page.route('**/api/sample-requests', (r) => r.fulfill({ json: { ok: true, ref: 'SR-77', mailSent: true } }))
    await page.goto('/en/sample-box')
    await expect(page.getByText(/Samples ship by DHL/)).toBeVisible()
    await page.getByLabel('Your name').fill('Anna Keller')
    await page.getByLabel('Email').fill('anna@example.com')
    await page.getByLabel('Country').fill('Germany')
    await page.getByLabel('Shipping address for the courier').fill('1 Test Street, Berlin')
    await page.getByRole('button', { name: 'Send sample request' }).click()
    await expect(page).toHaveURL(/sample-box/)
    await expect(page.getByText('Thank you. Your request is with the team. Reference SR-77.')).toHaveCount(0) // consent missing
    await page.getByRole('checkbox', { name: /I agree/ }).check()
    await page.getByRole('button', { name: 'Send sample request' }).click()
    await expect(page.getByText('Thank you. Your request is with the team. Reference SR-77.')).toBeVisible()
    expect(await page.evaluate((k) => window.localStorage.getItem(k), BOX_KEY)).toBeNull()
  })

  test('the header shows how many samples are in the box', async ({ page }) => {
    await page.addInitScript(([k, v]) => window.localStorage.setItem(k, v), [BOX_KEY, JSON.stringify([lot(1), lot(2)])])
    await page.goto('/en')
    await expect(page.locator('header a[href$="/sample-box"]')).toContainText('2')
  })

  test('adding from the offer list puts a lot in the box (skipped when there are no lots)', async ({ page }) => {
    await page.goto('/en/coffee')
    const add = page.getByRole('button', { name: 'Add to sample box' }).first()
    test.skip((await add.count()) === 0, 'no lots with samples in this database')
    await add.click()
    await expect(page.getByRole('button', { name: 'In your sample box' }).first()).toBeVisible()
    await expect(page.locator('header a[href$="/sample-box"]')).toContainText('1')
  })
})

test.describe('sample request API', () => {
  const ok = {
    name: 'Anna Keller',
    email: 'anna@example.com',
    country: 'Germany',
    shippingAddress: '1 Test Street, Berlin',
    consent: true,
    lots: ['TST-1-X'],
  }
  test('rejects bad requests before touching the database', async ({ request }) => {
    for (const body of [
      { ...ok, consent: false },
      { ...ok, email: 'nope' },
      { ...ok, lots: [] },
      { ...ok, lots: ['A-1-1', 'A-1-2', 'A-1-3', 'A-1-4', 'A-1-5', 'A-1-6'] },
      { ...ok, lots: ['<b>'] },
      { ...ok, message: 'x'.repeat(2000) },
    ]) {
      const res = await request.post('/api/sample-requests', { data: body, headers: headers() })
      expect(res.status(), JSON.stringify(body).slice(0, 60)).toBe(422)
      expect((await res.json()).ok).toBe(false)
    }
  })
  test('rejects a body that is not JSON', async ({ request }) => {
    const res = await request.post('/api/sample-requests', {
      data: 'plain text',
      headers: { ...headers(), 'content-type': 'text/plain' },
    })
    expect(res.status()).toBe(400)
  })
  test('a filled honeypot looks like success and stores nothing', async ({ request }) => {
    const res = await request.post('/api/sample-requests', {
      data: { ...ok, website: 'http://spam.example' },
      headers: headers(),
    })
    expect(res.status()).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true, ref: 'SR-0' }) // looks like success; nothing is stored
  })
  test('slows down a flood from one address', async ({ request }) => {
    const h = {
      'x-ratelimit-bypass': 'off',
      'x-forwarded-for': `10.8.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`,
    }
    const codes: number[] = []
    for (let i = 0; i < 7; i++)
      codes.push((await request.post('/api/sample-requests', { data: { ...ok, consent: false }, headers: h })).status())
    expect(codes.slice(0, 5).every((c) => c === 422)).toBe(true)
    expect(codes.slice(5)).toEqual([429, 429])
  })
  test('only POST is allowed', async ({ request }) => {
    expect((await request.get('/api/sample-requests')).status()).toBe(405)
  })
})

test('no horizontal scrolling on the new pages on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only')
  await page.addInitScript(([k, v]) => window.localStorage.setItem(k, v), [BOX_KEY, JSON.stringify([lot(1), lot(2)])])
  for (const p of ['/coffee', '/coffee/compare', '/sample-box', '/coffee/compare?lots=NOPE-1-1']) {
    await page.goto(`/en${p}`)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(over, `overflow on ${p}`).toBeLessThanOrEqual(1)
  }
})
