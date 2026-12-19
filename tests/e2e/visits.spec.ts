import { expect, test } from '@playwright/test'
import { clientIp, clientIpHeaders } from './client-ip'

// DB-independent: the page, the form behaviour and the API checks that happen before any database call.
// Real requests are never stored here; success is mocked in the browser.

const headers = () => clientIpHeaders(6)
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)

const valid = {
  session: 'cupping',
  from: day(10),
  to: day(12),
  slot: 9,
  groupSize: 3,
  name: 'Anna Berg',
  email: 'anna@example.com',
  consent: true,
  locale: 'en',
}

test.describe('visit page', () => {
  test('shows the three session types, the steps, and the Addis Ababa hours', async ({ page }) => {
    await page.goto('/en/visits')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Origin trips and cupping')
    await expect(page.getByRole('radio', { name: /Cupping session/ })).toBeChecked()
    await expect(page.getByRole('radio', { name: /Origin trip/ })).toBeVisible()
    await expect(page.getByRole('radio', { name: /Something else/ })).toBeVisible()
    await expect(page.getByText('Nothing is booked until then.')).toBeVisible()
    const options = await page.getByLabel('Preferred start (Addis Ababa time)').locator('option').allTextContents()
    expect(options[0]).toBe('08:00 EAT')
    expect(options).toContain('16:00 EAT')
    await expect(page.getByText('coming in module')).toHaveCount(0)
  })

  test('requires consent and the fields a request needs (native validation, no script needed)', async ({ page }) => {
    await page.goto('/en/visits')
    await page.getByRole('button', { name: 'Send visit request' }).click()
    await expect(page).toHaveURL(/\/en\/visits$/)
    await expect(page.getByLabel('Earliest day')).toHaveJSProperty('validity.valueMissing', true)
    await expect(page.getByRole('checkbox')).toHaveAttribute('required', '')
  })
})

test.describe('time zone readout', () => {
  test.use({ timezoneId: 'Asia/Kolkata' })
  test('shows the same moment in the guest zone and follows the chosen hour', async ({ page }) => {
    await page.goto('/en/visits')
    await formIsLive(page)
    await page.getByLabel('Earliest day').fill(day(10))
    await expect(page.getByText(/In your time zone \(Asia\/(Kolkata|Calcutta)\)/)).toContainText('11:30')
    await page.getByLabel('Preferred start (Addis Ababa time)').selectOption('14')
    await expect(page.getByText(/In your time zone \(Asia\/(Kolkata|Calcutta)\)/)).toContainText('16:30')
  })
})

test.describe('guest in Addis Ababa', () => {
  test.use({ timezoneId: 'Africa/Addis_Ababa' })
  test('sees no second time, because it would be the same', async ({ page }) => {
    await page.goto('/en/visits')
    await formIsLive(page)
    await page.getByLabel('Earliest day').fill(day(10))
    await expect(page.getByText(/In your time zone/)).toHaveCount(0)
  })
})

// React has to take the form over before any of this works: until then a fill is invisible to the component and
// the submit button posts natively. "Earliest day" gets its min attribute from an effect that runs on mount, so
// a min means the form is live. Without this wait these tests race hydration and fail about one run in three.
async function formIsLive(page: import('@playwright/test').Page) {
  await expect(page.getByLabel('Earliest day')).toHaveAttribute('min', /\d{4}-\d{2}-\d{2}/)
}

async function fillForm(page: import('@playwright/test').Page, from: string, to: string) {
  await formIsLive(page)
  await page.getByLabel('Earliest day').fill(from)
  await page.getByLabel('Latest day').fill(to)
  await page.getByLabel('Number of guests').fill('3')
  await page.getByLabel('Your name').fill('Anna Berg')
  await page.getByLabel('Email').fill('anna@example.com')
  await page.getByRole('checkbox').check()
}

test.describe('sending', () => {
  test('success shows the reference, is honest that nothing is booked, and offers the calendar hold', async ({
    page,
  }) => {
    let sent: Record<string, unknown> = {}
    await page.route('**/api/visit-requests', async (route) => {
      sent = route.request().postDataJSON()
      await route.fulfill({
        json: { ok: true, ref: 'VR-7', icsPath: '/api/visit-requests/7/ics?t=abc', mailSent: true },
      })
    })
    await page.goto('/en/visits')
    await fillForm(page, day(10), day(12))
    await page.getByRole('button', { name: 'Send visit request' }).click()
    const ok = page.getByRole('status')
    await expect(ok).toContainText('VR-7')
    await expect(ok).toContainText('This is not a booking yet')
    await expect(ok).toContainText('anna@example.com')
    const link = ok.getByRole('link', { name: /tentative hold/ })
    await expect(link).toHaveAttribute('href', '/api/visit-requests/7/ics?t=abc')
    await expect(link).toHaveAttribute('download', '')
    expect(sent).toMatchObject({ session: 'cupping', slot: 9, groupSize: 3, consent: true, website: '' })
    expect(typeof sent.timeZone).toBe('string')
  })

  test('a window longer than 31 days is stopped in the browser with a clear message', async ({ page }) => {
    let called = false
    await page.route('**/api/visit-requests', async (route) => {
      called = true
      await route.abort()
    })
    await page.goto('/en/visits')
    await fillForm(page, day(10), day(60))
    await page.getByRole('button', { name: 'Send visit request' }).click()
    await expect(page.getByRole('alert').filter({ hasText: '31 days' })).toBeVisible()
    expect(called).toBe(false)
  })

  test('a server answer about the dates and a rate limit are both shown in words', async ({ page }) => {
    await page.route('**/api/visit-requests', (route) =>
      route.fulfill({ status: 422, json: { ok: false, error: 'dates', detail: 'past' } }),
    )
    await page.goto('/en/visits')
    await fillForm(page, day(10), day(12))
    await page.getByRole('button', { name: 'Send visit request' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'cannot be in the past' })).toBeVisible()

    await page.unroute('**/api/visit-requests')
    await page.route('**/api/visit-requests', (route) =>
      route.fulfill({ status: 429, json: { ok: false, error: 'tooMany' } }),
    )
    await page.getByRole('button', { name: 'Send visit request' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Too many requests' })).toBeVisible()
  })
})

test.describe('visit API', () => {
  test('refuses a request without consent, with a hostile hour, or with an unknown session', async ({ request }) => {
    for (const bad of [{ consent: false }, { slot: 3 }, { session: 'spa' }, { groupSize: 500 }, { email: 'x' }]) {
      const res = await request.post('/api/visit-requests', { data: { ...valid, ...bad }, headers: headers() })
      expect(res.status(), JSON.stringify(bad)).toBe(422)
    }
  })

  test('a filled honeypot looks like success and stores nothing', async ({ request }) => {
    const res = await request.post('/api/visit-requests', {
      data: { ...valid, website: 'http://spam.example' },
      headers: headers(),
    })
    expect(res.status()).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true, ref: 'VR-0' })
  })

  test('is POST only and rejects a body that is not JSON', async ({ request }) => {
    expect((await request.get('/api/visit-requests')).status()).toBe(405)
    const res = await request.post('/api/visit-requests', { data: 'not json', headers: headers() })
    expect(res.status()).toBe(400)
  })

  test('a flood from one address is slowed down', async ({ request }) => {
    const h = {
      'x-ratelimit-bypass': 'off',
      'x-forwarded-for': clientIp(16),
    }
    const codes: number[] = []
    for (let i = 0; i < 7; i++) {
      codes.push(
        (await request.post('/api/visit-requests', { data: { ...valid, consent: false }, headers: h })).status(),
      )
    }
    expect(codes.slice(0, 5).every((c) => c === 422)).toBe(true)
    expect(codes.at(-1)).toBe(429)
  })

  test('the calendar link is a 404 for a missing, short or malformed token, with no detail given away', async ({
    request,
  }) => {
    for (const url of [
      '/api/visit-requests/1/ics',
      '/api/visit-requests/1/ics?t=abc',
      `/api/visit-requests/1/ics?t=${'a'.repeat(48)}`,
      `/api/visit-requests/abc/ics?t=${'a'.repeat(48)}`,
      `/api/visit-requests/99999999999/ics?t=${'a'.repeat(48)}`,
    ]) {
      const res = await request.get(url, { headers: headers() })
      expect(res.status(), url).toBe(404)
      expect(await res.text()).toBe('Not found')
    }
  })
})
