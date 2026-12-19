import { expect, test } from '@playwright/test'
import { PAGE_BACKDROP } from '../../src/lib/backdrops'
import { PAGES } from '../../src/lib/pages'

test.describe('page backdrops', () => {
  for (const p of PAGES.filter((x) => PAGE_BACKDROP[x.key] && x.key !== 'portal')) {
    test(`${p.path} shows its own drawing, hidden from assistive tech`, async ({ page }) => {
      await page.goto(`/en${p.path === '/' ? '' : p.path}`)
      const art = page.locator(`svg[data-backdrop="${PAGE_BACKDROP[p.key]?.art}"]`).first()
      await expect(art).toHaveAttribute('aria-hidden', 'true')
      await expect(art).toHaveCount(1)
      await expect(page.locator('h1')).toHaveCount(1)
    })
  }
  test('the page header carries the drifting colour fields, hidden from assistive tech', async ({ page }) => {
    await page.goto('/en/about')
    const aurora = page.locator('.aurora')
    await expect(aurora).toHaveAttribute('aria-hidden', 'true')
    await expect(aurora.locator('i')).toHaveCount(3)
    const moving = await page
      .locator('.aurora i')
      .first()
      .evaluate((el) => getComputedStyle(el).animationName)
    expect(moving).not.toBe('none')
  })

  test('reduced motion: the drawings are still and no horizontal scroll appears', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/en/sites')
    const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(w).toBeLessThanOrEqual(0)
    for (const sel of ['.aurora i', '.drift']) {
      const d = await page
        .locator(sel)
        .first()
        .evaluate((el) => getComputedStyle(el).animationDuration)
      expect(d, sel).toBe('0s')
    }
  })
})

test.describe('surfaces', () => {
  test('the page carries the paper tile and the lot cards carry their process mark', async ({ page }) => {
    await page.goto('/en/coffee')
    const tex = page.locator('.page-tex')
    await expect(tex).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('.page-wash')).toHaveAttribute('aria-hidden', 'true')
    // the page's photograph, not a colour, stands behind it
    const img = await tex.evaluate((el) => getComputedStyle(el).backgroundImage)
    expect(img).toContain('/media/')
    const cards = page.locator('.card-tex')
    expect(await cards.count()).toBeGreaterThan(0)
    const motifs = page.locator('svg[data-motif]')
    const n = await motifs.count()
    if (n > 0) {
      await expect(motifs.first()).toHaveAttribute('aria-hidden', 'true')
      for (const m of await motifs.all())
        expect(['Washed', 'Natural', 'Honey', 'Experimental']).toContain(await m.getAttribute('data-motif'))
    }
  })

  test('the home film is silent, decorative, and gone under reduced motion', async ({ page }) => {
    await page.goto('/en')
    const film = page.locator('video.hero-film')
    await expect(film).toHaveAttribute('aria-hidden', 'true')
    await expect(film).toHaveAttribute('preload', 'none')
    expect(await film.evaluate((v: HTMLVideoElement) => v.muted && v.loop)).toBe(true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/en')
    await expect(page.locator('video.hero-film')).toBeHidden()
  })
})

test.describe('films', () => {
  test('a page with a film plays it silently and drops it under reduced motion', async ({ page }) => {
    await page.goto('/en/coffee')
    const film = page.locator('video.hero-film')
    await expect(film).toHaveAttribute('aria-hidden', 'true')
    await expect(film).toHaveAttribute('preload', 'none')
    expect(await film.evaluate((v: HTMLVideoElement) => v.muted && v.loop)).toBe(true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/en/coffee')
    await expect(page.locator('video.hero-film')).toBeHidden()
  })
})
