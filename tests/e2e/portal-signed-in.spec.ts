import { readFileSync } from 'node:fs'
import { expect, type Page, test } from '@playwright/test'

// Signed-in checks need accounts. They run only when E2E_PORTAL_FILE points at the JSON that
//   PORTAL_DEMO=add PORTAL_DEMO_OUT=<file> pnpm seed:portal-demo
// writes. Use a development or test database for that, never a live one.
const file = process.env.E2E_PORTAL_FILE
type Who = { email: string; password: string }
const demo = file
  ? (JSON.parse(readFileSync(file, 'utf8')) as {
      buyerA: Who & { shipmentDevice: string }
      buyerB: Who
      producer: Who & { foreignLotId: number }
    })
  : null

test.skip(!demo, 'set E2E_PORTAL_FILE to run the signed-in portal checks')

async function signIn(page: Page, who: Who) {
  await page.goto('/en/portal')
  await page.getByLabel('Email').fill(who.email)
  await page.getByLabel('Password').fill(who.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
}

test.describe('portal, signed in', () => {
  test('the session cookie cannot be read by page scripts and is not sent cross-site', async ({ page, context }) => {
    await signIn(page, (demo as NonNullable<typeof demo>).buyerA)
    const cookie = (await context.cookies()).find((c) => c.name === 'payload-token')
    expect(cookie?.httpOnly).toBe(true)
    expect(cookie?.sameSite).toBe('Lax')
    expect(await page.evaluate(() => document.cookie)).not.toContain('payload-token')
  })

  test('a buyer sees their own contracts and shipment, not another buyer’s', async ({ page }) => {
    const d = demo as NonNullable<typeof demo>
    await signIn(page, d.buyerA)
    await expect(page.getByRole('heading', { name: 'Contracts', level: 2 })).toBeVisible()
    await expect(page.getByText('DEMO-C-A').filter({ visible: true }).first()).toBeVisible()
    await expect(page.getByText('DEMO-TQ-A1').filter({ visible: true }).first()).toBeVisible()
    await expect(page.getByText('DEMO-C-B')).toHaveCount(0)
    await expect(page.getByText('DEMO-TQ-B1')).toHaveCount(0)
    await expect(
      page.getByRole('link', { name: /Open readings for device DEMO-TQ-A1|DEMO-TQ-A1/ }).first(),
    ).toBeVisible()
  })

  test('the shipment page shows both charts, a summary and a CSV with every reading', async ({ page }) => {
    await signIn(page, (demo as NonNullable<typeof demo>).buyerA)
    await page
      .getByRole('link', { name: /DEMO-TQ-A1/ })
      .first()
      .click()
    await expect(page.getByRole('heading', { name: 'Shipment DEMO-TQ-A1', level: 2 }).first()).toBeVisible()
    await expect(page.getByRole('img', { name: 'Temperature over time' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Relative humidity over time' })).toBeVisible()
    await expect(page.getByText('1,440', { exact: true })).toBeVisible()
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download CSV' }).click(),
    ])
    expect(dl.suggestedFilename()).toBe('trace-iq-DEMO-TQ-A1-readings.csv')
    const lines = readFileSync(await dl.path(), 'utf8')
      .trimEnd()
      .split('\n')
    expect(lines[0]).toBe('time_utc,time_eat,temperature_c,humidity_rh_pct,lat,lng')
    expect(lines).toHaveLength(1441)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over).toBeLessThanOrEqual(0)
  })

  test('another buyer gets a 404 for that shipment page and for its readings', async ({ browser, page }) => {
    const d = demo as NonNullable<typeof demo>
    await signIn(page, d.buyerA)
    const href = await page
      .getByRole('link', { name: /DEMO-TQ-A1/ })
      .first()
      .getAttribute('href')
    const id = href?.split('/').pop()
    expect(id).toMatch(/^\d+$/)

    const other = await browser.newContext()
    const p2 = await other.newPage()
    await signIn(p2, d.buyerB)
    const res = await p2.goto(`/en/portal/shipments/${id}`)
    expect(res?.status()).toBe(404)
    const api = await p2.evaluate(async (n) => (await fetch(`/api/shipments/${n}/readings`)).status, id)
    expect(api).toBe(404)
    await other.close()
  })

  test('a producer updates bags on their own lot and nothing else; the change survives a reload', async ({
    page,
  }, info) => {
    await signIn(page, (demo as NonNullable<typeof demo>).producer)
    // Each project edits its own lot so the desktop and phone runs never fight over one value.
    const lot = info.project.name === 'mobile' ? 'DEMO-LOT-02' : 'DEMO-LOT-01'
    const bags = info.project.name === 'mobile' ? '66' : '77'
    await page.getByLabel(`Bags for lot ${lot}`).fill(bags)
    await page
      .getByLabel(`Bags for lot ${lot}`)
      .locator('xpath=ancestor::form')
      .getByRole('button', { name: 'Save' })
      .click()
    await expect(page.getByText('Saved.').first()).toBeVisible()
    await page.reload()
    await expect(page.getByLabel(`Bags for lot ${lot}`)).toHaveValue(bags)

    const foreignId = (demo as NonNullable<typeof demo>).producer.foreignLotId
    const attempt = await page.evaluate(async (foreign) => {
      const list = (await (await fetch('/api/lots?limit=100')).json()) as { docs: { id: number; lotId: string }[] }
      const id = list.docs.find((l) => l.lotId === 'DEMO-LOT-01')?.id
      const patch = (target: number | undefined, body: unknown) =>
        fetch(`/api/lots/${target}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }).then((r) => r.status)
      return {
        published: await patch(id, { published: true }),
        pricing: await patch(id, { pricing: 'set-by-producer' }),
        foreign: await patch(foreign, { bags: 1 }),
        sees: list.docs.some((l) => l.lotId === 'DEMO-LOT-03'),
      }
    }, foreignId)
    expect(attempt.published).toBe(403)
    expect(attempt.pricing).toBe(403)
    expect([403, 404]).toContain(attempt.foreign)
    expect(attempt.sees).toBe(false)
  })

  test('a producer is turned away from the admin area and from shipment data', async ({ page }) => {
    await signIn(page, (demo as NonNullable<typeof demo>).producer)
    await page.goto('/admin')
    await expect(page).toHaveURL(/unauthorized|login/)
    const api = await page.evaluate(async () => (await fetch('/api/shipments/1/readings')).status)
    expect(api).toBe(404)
  })

  test('signing out returns to the sign-in form and the old session stops working', async ({ page }) => {
    await signIn(page, (demo as NonNullable<typeof demo>).buyerA)
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page.getByRole('heading', { name: 'Sign in', level: 2 })).toBeVisible()
    const status = await page.evaluate(async () => (await fetch('/api/shipments/1/readings')).status)
    expect(status).toBe(401)
  })
})
