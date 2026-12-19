import { expect, type Page, test } from '@playwright/test'
import { clientIpHeaders } from './client-ip'

// The demo is simulated and needs no database. The webhook checks here are the ones that happen before any database call.

const URL = '/en/tools/trace-iq'
const slider = (page: Page) => page.getByRole('slider', { name: 'Reading' })
const field = (page: Page, name: string) => page.locator(`[data-field="${name}"]`)
const eventCount = async (page: Page) =>
  Number(/(\d+)/.exec((await field(page, 'event-count').textContent()) ?? '')?.[1] ?? Number.NaN)

const headers = () => clientIpHeaders(5)

test.describe('Trace IQ demo', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(URL)
    await expect(slider(page)).toBeVisible()
    await expect(field(page, 'temp')).toContainText('°C')
  })

  test('says clearly that the data is simulated, and opens on a reading with a breach', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Trace IQ')
    await expect(page.getByText('Simulated demo data. Not a live shipment.')).toBeVisible()
    await expect(page.getByText('are not connected yet')).toBeVisible()
    await expect(field(page, 'status')).toContainText('Breach: temperature above 30.0')
    await expect(page.getByRole('img', { name: /Schematic route map from Addis Ababa to Hamburg/ })).toBeVisible()
    expect(await eventCount(page)).toBe(2)
    // times in the list are Addis Ababa time in a fixed format, so the server and the browser always agree
    await expect(page.getByText('2026-03-07 14:00 EAT')).toBeVisible()
  })

  test('scenarios: clean has no breaches, stress has more than typical', async ({ page }) => {
    await page.getByRole('button', { name: 'Clean voyage' }).click()
    await expect(page.getByRole('button', { name: 'Clean voyage' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('No breaches at these limits.')).toBeVisible()
    await expect(field(page, 'status')).toContainText('Within limits')
    await page.getByRole('button', { name: 'Stress test' }).click()
    await expect.poll(() => eventCount(page)).toBeGreaterThan(5)
    await page.getByRole('button', { name: 'Typical voyage' }).click()
    await expect.poll(() => eventCount(page)).toBe(2)
  })

  test('the keyboard moves through the readings: Home, End, arrows', async ({ page }) => {
    const s = slider(page)
    await s.focus()
    await page.keyboard.press('Home')
    await expect(field(page, 'count')).toContainText('1 of 2,880 · day 1')
    await expect(field(page, 'leg')).toContainText('Addis Ababa')
    await page.keyboard.press('ArrowRight')
    await expect(field(page, 'count')).toContainText('2 of 2,880')
    await page.keyboard.press('End')
    await expect(field(page, 'count')).toContainText('2,880 of 2,880 · day 60')
    await expect(field(page, 'leg')).toContainText('Hamburg terminal dwell')
    await expect(s).toHaveAttribute('aria-valuetext', /^Day 60, [\d.]+ degrees, \d+ percent humidity/)
  })

  test('a breach in the list jumps to its reading, and the reading says it is a breach', async ({ page }) => {
    await slider(page).focus()
    await page.keyboard.press('Home')
    await expect(field(page, 'status')).toContainText('Within limits')
    await page.getByRole('button', { name: 'Jump to reading' }).last().click()
    await expect(field(page, 'status')).toContainText('Breach: humidity above 70')
    await expect(field(page, 'status')).toHaveAttribute('data-state', 'breach')
  })

  test('changing a limit changes the breaches', async ({ page }) => {
    const t = page.getByLabel('Temperature limit')
    await t.focus()
    await page.keyboard.press('End') // 36 °C: no temperature breach left
    await expect(page.getByText('Temperature above limit')).toHaveCount(0)
    await page.keyboard.press('Home') // 24 °C: far more
    await expect.poll(() => eventCount(page)).toBeGreaterThan(2)
    await expect(page.getByText('limit 24.0 °C').first()).toBeVisible()
  })

  test('the window changes the number of readings: 90 days is 4,320', async ({ page }) => {
    await page.getByLabel('Window').selectOption('90')
    await slider(page).focus()
    await page.keyboard.press('End')
    await expect(field(page, 'count')).toContainText('4,320 of 4,320 · day 90')
    await page.getByLabel('Destination').selectOption('Oakland')
    await expect(page.getByRole('img', { name: /to Oakland/ })).toBeVisible()
    // Choosing a destination leaves the focus on that select, where End would jump the option list instead of
    // moving the slider. Put the focus back on the slider before asking for the last reading.
    await slider(page).focus()
    await page.keyboard.press('End')
    await expect(field(page, 'leg')).toContainText('Oakland terminal dwell')
  })

  test('the daily table is the text alternative: one row per day, and it follows the window', async ({ page }) => {
    await page.getByText('Daily summary table').click()
    await expect(page.locator('tbody tr')).toHaveCount(60)
    await expect(page.getByRole('columnheader', { name: 'Max °C' })).toBeVisible()
    await page.getByLabel('Window').selectOption('30')
    await expect(page.locator('tbody tr')).toHaveCount(30)
  })

  test('the charts are drawn (not blank) and a click on a chart moves the reading', async ({ page }) => {
    const drawn = await page.evaluate(() =>
      [...document.querySelectorAll('canvas')].map((c) => {
        const d = c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data
        let n = 0
        if (d) for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++
        return n
      }),
    )
    expect(drawn).toHaveLength(4)
    for (const n of drawn) expect(n).toBeGreaterThan(200)
    await page.locator('canvas').first().scrollIntoViewIfNeeded()
    const box = await page.locator('canvas').first().boundingBox()
    if (!box) throw new Error('no chart')
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5)
    const v = Number(await slider(page).inputValue())
    expect(v).toBeGreaterThan(1200)
    expect(v).toBeLessThan(1700)
  })

  test('Play runs the reading forward and Pause stops it', async ({ page }) => {
    const s = slider(page)
    await slider(page).focus()
    await page.keyboard.press('Home')
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(async () => Number(await s.inputValue())).toBeGreaterThan(100)
    await page.getByRole('button', { name: 'Pause' }).click()
    const stopped = Number(await s.inputValue())
    await page.waitForTimeout(300)
    expect(Number(await s.inputValue())).toBe(stopped)
  })

  test('touching the slider while playing stops the play', async ({ page }) => {
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await slider(page).focus()
    await page.keyboard.press('Home')
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible()
    await expect(slider(page)).toHaveValue('0')
  })

  test('with reduced motion, Play jumps a day at a time instead of sweeping', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    const s = slider(page)
    await s.focus()
    await page.keyboard.press('Home')
    await page.getByRole('button', { name: 'Play' }).click()
    await expect.poll(async () => Number(await s.inputValue()), { timeout: 5000 }).toBeGreaterThanOrEqual(96)
    await page.getByRole('button', { name: 'Pause' }).click()
    expect(Number(await s.inputValue()) % 48).toBe(0)
  })

  test('Copy CSV puts every simulated reading on the clipboard', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only here')
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.getByRole('button', { name: 'Copy CSV' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Copied 2,880 simulated rows.' })).toBeVisible()
    const csv = await page.evaluate(() => navigator.clipboard.readText())
    // Windows hands clipboard text back with CRLF line endings, so accept both
    const lines = csv.trimEnd().split(/\r?\n/)
    expect(lines[0]).toBe('reading,time_eat,leg,lat,lon,temp_c,rh_pct,breach')
    expect(lines).toHaveLength(2881)
  })

  test('Download CSV saves a file named for the voyage', async ({ page }) => {
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download CSV' }).click(),
    ])
    expect(dl.suggestedFilename()).toBe('trace-iq-demo-hamburg-typical.csv')
    const text = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8')
    expect(text.split('\n').length).toBe(2882)
  })

  test('scrubbing 4,320 readings costs well under one 60 fps frame', async ({ page }) => {
    await page.getByLabel('Window').selectOption('90')
    const ms = await page.evaluate(async () => {
      const el = document.querySelector('input[aria-label="Reading"]') as HTMLInputElement
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      const t0 = performance.now()
      const steps = 600
      for (let k = 0; k < steps; k++) {
        set?.call(el, String(Math.round((k / steps) * 4319)))
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }
      return (performance.now() - t0) / steps
    })
    expect(ms).toBeLessThan(8) // a 60 fps frame is 16.7 ms; CI machines are slow, so the bar is half of that
  })

  test('no sideways scrolling, and the form sends a Trace IQ unit request', async ({ page }) => {
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBeLessThanOrEqual(0)
    let body = ''
    await page.route('**/api/quotes', async (route) => {
      body = route.request().postData() ?? ''
      await route.fulfill({ json: { ok: true, ref: 'QR-7', mailSent: true, files: 0 } })
    })
    const form = page.locator('#quote form')
    await form.getByLabel('Your name').fill('Anna Berg')
    await form.getByLabel('Email', { exact: true }).fill('anna@example.com')
    await form.getByLabel(/Tell us what you need/).fill('Ten units for a trial shipment to Hamburg.')
    await form.getByRole('checkbox', { name: /I agree/ }).check()
    await form.getByRole('button', { name: 'Send quote request' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'QR-7' })).toBeVisible()
    expect(body).toContain('name="type"')
    expect(body).toContain('trace-iq-unit')
  })
})

test('the Amharic and Oromo pages show the demo with English text and the usual notice', async ({ page }) => {
  for (const l of ['am', 'om']) {
    await page.goto(`/${l}/tools/trace-iq`)
    await expect(slider(page)).toBeVisible()
    await expect(field(page, 'temp')).toContainText('°C')
  }
})

test.describe('Trace IQ webhook (checks before the database)', () => {
  const body = JSON.stringify({ deviceId: 'TQ-1', readings: [{ at: new Date().toISOString(), temperatureC: 21 }] })

  test('is POST only, and never accepts unsigned or wrongly signed data', async ({ request }) => {
    expect((await request.get('/api/trace-iq/webhook')).status()).toBe(405)
    // 503 when no secret is configured on this server, 401 when one is: never a success
    const extra: Record<string, string>[] = [
      {},
      { 'x-traceiq-timestamp': String(Math.floor(Date.now() / 1000)), 'x-traceiq-signature': 'sha256=00' },
    ]
    for (const h of extra) {
      const res = await request.post('/api/trace-iq/webhook', {
        data: body,
        headers: { ...headers(), 'content-type': 'application/json', ...h },
      })
      expect([401, 503]).toContain(res.status())
    }
  })

  test('refuses an oversize body', async ({ request }) => {
    const res = await request.post('/api/trace-iq/webhook', {
      data: 'x'.repeat(300_000),
      headers: { ...headers(), 'content-type': 'text/plain' },
    })
    expect([413, 503]).toContain(res.status())
  })

  test('the readings API needs a sign-in', async ({ request }) => {
    const res = await request.get('/api/shipments/1/readings')
    expect([401, 404, 500]).toContain(res.status())
    expect(res.status()).not.toBe(200)
  })
})
