import { expect, test } from '@playwright/test'
import { PAGES } from '../../src/lib/pages'
import { SITES } from '../../src/lib/sites'

const LOCALES = ['en', 'am', 'om'] as const
const paths = [...PAGES.map((p) => (p.path === '/' ? '' : p.path)), ...SITES.map((s) => `/sites/${s.slug}`)]

test('the bare domain redirects to English', async ({ page }) => {
  const res = await page.goto('/')
  expect(res?.ok()).toBe(true)
  await expect(page).toHaveURL(/\/en$/)
})

for (const locale of LOCALES) {
  test.describe(`${locale} pages`, () => {
    for (const p of paths) {
      const url = `/${locale}${p}`
      test(`renders ${url}`, async ({ page }) => {
        const errors: string[] = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
        const res = await page.goto(url)
        expect(res?.status(), url).toBe(200)
        await expect(page.locator('html')).toHaveAttribute('lang', locale)
        await expect(page.locator('h1')).toBeVisible()
        const logo = page.locator('header img[src="/brand/logo-white.svg"]')
        await expect
          .poll(() => logo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), {
            message: `logo on ${url}`,
          })
          .toBe(true)
        expect(errors, `browser errors on ${url}`).toEqual([])
      })
    }
  })
}

test('language switch keeps the page and shows the translation notice', async ({ page }) => {
  await page.goto('/en/about')
  await page.locator('a[hreflang="am"]').first().click()
  await expect(page).toHaveURL(/\/am\/about$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'am')
  await expect(page.getByRole('note')).toBeVisible()
})

test('Amharic headline renders in Ethiopic script', async ({ page }) => {
  await page.goto('/am')
  await expect(page.locator('h1')).toHaveText(/[ሀ-፿]/)
})

test('favicon and hreflang alternates are set', async ({ page }) => {
  await page.goto('/en/sites')
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/brand/favicon.svg')
  for (const l of LOCALES) await expect(page.locator(`link[rel="alternate"][hreflang="${l}"]`)).toHaveCount(1)
})

test('mobile menu lists the main pages', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only')
  await page.goto('/en')
  await page.getByText('Menu').click()
  await expect(page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'Coffee' })).toBeVisible()
})
