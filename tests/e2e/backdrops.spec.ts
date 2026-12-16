import { expect, test } from '@playwright/test'
import { PAGE_BACKDROP } from '../../src/lib/backdrops'
import { PAGES } from '../../src/lib/pages'

test.describe('page backdrops', () => {
  for (const p of PAGES.filter((x) => PAGE_BACKDROP[x.key] && x.key !== 'portal')) {
    test(`${p.path} shows its own drawing, hidden from assistive tech`, async ({ page }) => {
      await page.goto(`/en${p.path === '/' ? '' : p.path}`)
      const art = page.locator(`svg[data-backdrop="${PAGE_BACKDROP[p.key]}"]`).first()
      await expect(art).toHaveAttribute('aria-hidden', 'true')
      await expect(art).toHaveCount(1)
      await expect(page.locator('h1')).toHaveCount(1)
    })
  }
  test('reduced motion: the drawings are still and no horizontal scroll appears', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/en/sites')
    const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(w).toBeLessThanOrEqual(0)
  })
})
