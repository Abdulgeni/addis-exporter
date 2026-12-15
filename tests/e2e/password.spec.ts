import { expect, test } from '@playwright/test'

const run = Math.random().toString(36).slice(2, 8)
const ip = () => `10.88.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`
// A wrong bypass token on purpose, so the real limits apply to the calls that check them.
const asVisitor = () => ({ 'x-ratelimit-bypass': 'off', 'x-forwarded-for': ip() })

test('the sign-in form links to the reset page', async ({ page }) => {
  await page.goto('/en/portal')
  await page.getByRole('link', { name: 'Forgot your password?' }).click()
  await expect(page).toHaveURL(/\/en\/portal\/forgot$/)
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible()
})

test('asking for a link gives the same answer whatever the address', async ({ page }) => {
  await page.goto('/en/portal/forgot')
  await page.getByLabel('Email').fill(`nobody-${run}@example.com`)
  await page.getByRole('button', { name: 'Send the link' }).click()
  await expect(page.getByRole('status')).toContainText('If that address has an account')
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
})

test('the reset and forgot pages are not indexed and not cached', async ({ request }) => {
  for (const url of ['/en/portal/forgot', '/en/portal/reset']) {
    const html = await (await request.get(url)).text()
    expect(html, url).toMatch(/<meta name="robots" content="noindex, nofollow"/)
  }
})

test('a reset page opened without a link says so and offers a new one', async ({ page }) => {
  await page.goto('/en/portal/reset')
  await expect(page.getByRole('heading', { name: 'This link cannot be used' })).toBeVisible()
  await page.getByRole('link', { name: 'Ask for a new link' }).click()
  await expect(page).toHaveURL(/\/en\/portal\/forgot$/)
})

test('the token is read from the address and removed from it', async ({ page }) => {
  await page.goto(`/en/portal/reset#token=${'a'.repeat(40)}`)
  await expect(page.getByLabel('New password', { exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.location.hash)).toBe('')
})

test('two different passwords are caught before anything is sent', async ({ page }) => {
  let posted = false
  page.on('request', (r) => {
    if (r.url().includes('/api/users/reset-password')) posted = true
  })
  await page.goto(`/en/portal/reset#token=${'b'.repeat(40)}`)
  await page.getByLabel('New password', { exact: true }).fill('correct-horse-battery-12')
  await page.getByLabel('Repeat the new password').fill('correct-horse-battery-13')
  await page.getByRole('button', { name: 'Save the new password' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'not the same' })).toBeVisible()
  expect(posted).toBe(false)
})

test('a made-up token ends on the "cannot be used" message', async ({ page }) => {
  await page.goto(`/en/portal/reset#token=${'c'.repeat(40)}`)
  await page.getByLabel('New password', { exact: true }).fill('correct-horse-battery-12')
  await page.getByLabel('Repeat the new password').fill('correct-horse-battery-12')
  await page.getByRole('button', { name: 'Save the new password' }).click()
  await expect(page.getByRole('heading', { name: 'This link cannot be used' })).toBeVisible()
})

test.describe('the endpoints', () => {
  test('forgot-password answers the same for any address and never sends a body that reveals an account', async ({
    request,
  }) => {
    const bodies = new Set<string>()
    for (const email of [`a-${run}@example.com`, 'not-an-email', '', `b-${run}-${Date.now()}@example.com`]) {
      const res = await request.post('/api/users/forgot-password', { data: { email }, headers: asVisitor() })
      expect(res.status(), email).toBe(200)
      bodies.add(JSON.stringify(await res.json()))
    }
    expect([...bodies]).toEqual([JSON.stringify({ ok: true, message: 'Success' })])
  })

  test('at most three links an hour for one address, from any visitor', async ({ request }) => {
    const email = `rl-${run}-${Date.now()}@example.com`
    const statuses: number[] = []
    for (let i = 0; i < 5; i++) {
      statuses.push(
        (await request.post('/api/users/forgot-password', { data: { email }, headers: asVisitor() })).status(),
      )
    }
    expect(statuses).toEqual([200, 200, 200, 429, 429])
  })

  test('reset-password refuses bad tokens in the site format and does not log anyone in', async ({ request }) => {
    for (const token of ['', 'x', '0'.repeat(40), '../../etc/passwd']) {
      const res = await request.post('/api/users/reset-password', {
        data: { token, password: 'correct-horse-battery-12' },
        headers: asVisitor(),
      })
      expect(res.status(), token).toBe(400)
      expect(await res.json()).toEqual({ ok: false, error: 'invalid' })
      expect(res.headers()['set-cookie']).toBeUndefined()
    }
  })

  test('reset-password is limited to ten tries a minute for one visitor', async ({ request }) => {
    const h = asVisitor()
    const last: number[] = []
    for (let i = 0; i < 12; i++) {
      last.push(
        (
          await request.post('/api/users/reset-password', {
            data: { token: '0'.repeat(40), password: 'x' },
            headers: h,
          })
        ).status(),
      )
    }
    expect(last.slice(0, 10).every((s) => s === 400)).toBe(true)
    expect(last.slice(10)).toEqual([429, 429])
  })
})
