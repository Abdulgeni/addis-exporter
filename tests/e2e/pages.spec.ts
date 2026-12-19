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
  const menu = page.getByRole('navigation', { name: 'Mobile' })
  // exact, because 'Find your coffee' also contains the word
  await expect(menu.getByRole('link', { name: 'Coffee', exact: true })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Find your coffee' })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Portal' })).toBeVisible()
})

test('footer shows the one contact phone number as a tel link', async ({ page }) => {
  await page.goto('/en')
  const link = page.locator('footer a[href="tel:+251903340405"]')
  await expect(link).toHaveText('+251 90 334 0405')
})

test('home film: every chapter is in the page and the sea chapter has the Trace IQ video', async ({ page }) => {
  await page.goto('/en')
  await expect(page.locator('[data-chapter]')).toHaveCount(7)
  // Pictures and the poster load only when a chapter is close to the screen, so scroll to the film first.
  await page.locator('[data-chapter]').nth(5).scrollIntoViewIfNeeded()
  const video = page.locator('video[poster="/media/traceiq-poster.webp"]')
  await expect(video).toHaveCount(1)
  await expect(video).toHaveAttribute('preload', 'none')
})

test('home film pins and cross-fades on desktop', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop only')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/en')
  await expect(page.locator('section.film.is-film')).toHaveCount(1)
  await page.locator('[data-stage]').scrollIntoViewIfNeeded()
  await page.mouse.wheel(0, 3200)
  await expect.poll(() => page.locator('[data-dot][aria-current="step"]').count()).toBe(1)
})

test('reduced motion keeps the film as a plain stacked list', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/en')
  await page.waitForTimeout(800)
  await expect(page.locator('section.film.is-film')).toHaveCount(0)
  await expect(page.locator('[data-chapter]').first()).toBeVisible()
  // Stacked: the last chapter sits in normal page flow, so scrolling to it makes it visible.
  await page.locator('[data-chapter]').last().scrollIntoViewIfNeeded()
  await expect(page.locator('[data-chapter]').last()).toBeVisible()
})

test('no page scrolls sideways on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only')
  for (const p of ['', '/about', '/services', '/services/local', '/services/international', '/contact', '/journal']) {
    await page.goto(`/en${p}`)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(over, `horizontal overflow on ${p || '/'}`).toBeLessThanOrEqual(1)
  }
})

test('journal shows an empty state, not an error, when there are no articles', async ({ page }) => {
  const res = await page.goto('/en/journal')
  expect(res?.status()).toBe(200)
  await expect(page.locator('h1')).toBeVisible()
})

test('an unknown article is a real 404', async ({ page }) => {
  const res = await page.goto('/en/journal/no-such-article')
  expect(res?.status()).toBe(404)
})
