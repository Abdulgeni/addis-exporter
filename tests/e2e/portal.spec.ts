import { expect, test } from '@playwright/test'

// These tests write nothing to the database: signed out, every attempt is refused or reads nothing.

test.describe('portal, signed out', () => {
  test('shows a labelled sign-in form, is never cached, and asks search engines to stay out', async ({ page }) => {
    const res = await page.goto('/en/portal')
    expect(res?.status()).toBe(200)
    expect(res?.headers()['cache-control'] ?? '').toContain('no-store')
    await expect(page.getByRole('heading', { name: 'Portal', level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Sign in', level: 2 })).toBeVisible()
    await expect(page.getByLabel('Email')).toHaveAttribute('autocomplete', 'username')
    await expect(page.getByLabel('Password')).toHaveAttribute('type', 'password')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.getByRole('button', { name: 'Sign out' })).toHaveCount(0)
  })

  test('a wrong password shows one plain message and sets no session', async ({ page, context }) => {
    await page.goto('/en/portal')
    await page.getByLabel('Email').fill('nobody-here@example.test')
    await page.getByLabel('Password').fill('not-the-password-1')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'The email or password is not right' })).toBeVisible()
    expect((await context.cookies()).filter((c) => c.name.includes('payload-token'))).toHaveLength(0)
    await expect(page.getByRole('heading', { name: 'Sign in', level: 2 })).toBeVisible()
  })

  test('a shipment page sends a signed-out visitor to the sign-in page; a bad id is a real 404', async ({ page }) => {
    await page.goto('/en/portal/shipments/1')
    await expect(page).toHaveURL(/\/en\/portal$/)
    await expect(page.getByRole('heading', { name: 'Sign in', level: 2 })).toBeVisible()
    const bad = await page.goto('/en/portal/shipments/abc')
    expect(bad?.status()).toBe(404)
  })

  test('the API gives a signed-out caller nothing and lets them change nothing', async ({ request }) => {
    for (const path of ['/api/contracts', '/api/shipments', '/api/readings', '/api/users', '/api/audit-log']) {
      const res = await request.get(path)
      expect([401, 403], `${path} answered ${res.status()}`).toContain(res.status())
    }
    const lot = await request.patch('/api/lots/1', { data: { bags: 1 } })
    expect([401, 403, 404]).toContain(lot.status())
    const create = await request.post('/api/users', {
      data: { email: 'x@example.test', password: 'Passw0rd-12345', role: 'admin' },
    })
    expect([401, 403]).toContain(create.status())
    expect((await request.get('/api/shipments/1/readings')).status()).toBe(401)
  })

  test('the page fits the screen and the other languages open without errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    for (const locale of ['en', 'am', 'om']) {
      await page.goto(`/${locale}/portal`)
      await expect(page.getByLabel('Email')).toBeVisible()
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(over, `${locale} overflows by ${over}px`).toBeLessThanOrEqual(0)
    }
    expect(errors).toEqual([])
  })
})
