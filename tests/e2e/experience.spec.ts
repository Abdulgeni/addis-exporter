import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { PAGES } from '../../src/lib/pages'
import { SITES } from '../../src/lib/sites'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
const paths = [...PAGES.map((p) => (p.path === '/' ? '' : p.path)), ...SITES.map((s) => `/sites/${s.slug}`)]

test.describe('dark mode', () => {
  test.use({ colorScheme: 'dark' })

  test('follows the device and has no axe violations on any page', async ({ page }) => {
    test.setTimeout(240_000)
    for (const p of [...new Set(paths)]) {
      await page.goto(`/en${p}`)
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(500)
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
      expect(
        violations.map((v) => `${p}: ${v.id} ${JSON.stringify(v.nodes.map((n) => n.target))}`),
        p,
      ).toEqual([])
    }
  })
})

test.describe('theme choice', () => {
  test.use({ colorScheme: 'light' })

  test('the toggle switches the theme and the choice survives a reload', async ({ page }) => {
    await page.goto('/en')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    const toggle = page.locator('footer').getByRole('button', { name: 'Dark mode' })
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('footer').getByRole('button', { name: 'Dark mode' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})

test.describe('guide (chat assistant)', () => {
  test('answers from the site facts and hands unknown questions to the team', async ({ page }) => {
    await page.goto('/en/coffee')
    await page.getByRole('button', { name: 'Ask us: the Addis Exporter guide' }).click()
    const dialog = page.getByRole('dialog', { name: 'Addis Exporter guide' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('log')).toContainText('welcome to Addis Exporter')

    await dialog.getByLabel('Type a question').fill('How many samples can I order?')
    await dialog.getByLabel('Type a question').press('Enter')
    await expect(dialog.getByRole('log')).toContainText('up to 5 samples')
    await expect(dialog.getByRole('link', { name: 'Open the sample box' })).toBeVisible()

    await dialog.getByRole('button', { name: 'Prices' }).click()
    await expect(dialog.getByRole('log')).toContainText('cannot quote one here')
    await expect(dialog.getByRole('log')).not.toContainText(/[$€£]/)

    await dialog.getByLabel('Type a question').fill('what is the weather tomorrow')
    await dialog.getByLabel('Type a question').press('Enter')
    await expect(dialog.getByRole('link', { name: 'Email the team' }).last()).toHaveAttribute(
      'href',
      'mailto:coffee@addisexporter.com',
    )
    await expect(dialog.getByRole('link', { name: /Call the team/ }).last()).toHaveAttribute(
      'href',
      'tel:+251903340405',
    )
  })

  test('Escape closes it and focus returns to the button; nothing is sent while chatting', async ({ page }) => {
    await page.goto('/en')
    const opener = page.getByRole('button', { name: 'Ask us: the Addis Exporter guide' })
    await opener.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel('Type a question')).toBeFocused()
    const sent: string[] = []
    page.on('request', (r) => {
      if (r.method() !== 'GET' || r.url().includes('/api/')) sent.push(`${r.method()} ${r.url()}`)
    })
    await dialog.getByRole('button', { name: 'Visits' }).click()
    await dialog.getByLabel('Type a question').fill('secret@example.com please call me')
    await dialog.getByLabel('Type a question').press('Enter')
    expect(sent).toEqual([])
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
  })

  test('a link inside an answer opens the page and closes the guide', async ({ page }) => {
    await page.goto('/en')
    await page.getByRole('button', { name: 'Ask us: the Addis Exporter guide' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Visits' }).click()
    await dialog.getByRole('link', { name: 'Request a visit' }).click()
    await expect(page).toHaveURL(/\/en\/visits$/)
    await expect(page.getByRole('dialog')).toBeHidden()
  })

  test('keeps working in Amharic, with the English text as the fallback', async ({ page }) => {
    await page.goto('/am')
    await page.getByRole('button', { name: /Ask us/ }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.getByRole('dialog').getByRole('button', { name: 'Prices' }).click()
    await expect(page.getByRole('dialog').getByRole('log')).toContainText('cannot quote one here')
  })

  test('has no axe violations when open', async ({ page }) => {
    await page.goto('/en/about')
    await page.getByRole('button', { name: 'Ask us: the Addis Exporter guide' }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Samples' })
      .or(page.getByRole('dialog').getByRole('button', { name: 'Sample box' }))
      .first()
      .click()
    await page.waitForTimeout(500)
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
    expect(violations.map((v) => `${v.id} ${JSON.stringify(v.nodes.map((n) => n.target))}`)).toEqual([])
  })
})

test.describe('taste matcher', () => {
  test('boxes and wheel pick the same flavours and results appear', async ({ page }) => {
    await page.goto('/en/tools/taste')
    const noLots = page.getByText('No lots are listed right now.')
    const none = page.getByText('Pick at least one flavour to see suggestions.')
    await expect(noLots.or(none)).toBeVisible()
    const hasLots = await none.isVisible()
    await page.getByLabel(/^Florals/).check()
    await expect(page.getByText('1 flavour chosen')).toBeVisible()
    await page.locator('[data-axis=fruit]').click() // the wheel
    await expect(page.getByLabel(/^Fruit/)).toBeChecked()
    await expect(page.getByText('2 flavours chosen')).toBeVisible()
    if (hasLots) {
      const first = page.locator('[data-fit]').first()
      await expect(first).toContainText(/Fit \d+%/)
      await expect(first).toContainText('Illustrative')
      await expect(first.getByRole('link', { name: 'Open the passport' })).toHaveAttribute('href', /\/en\/coffee\/.+/)
    } else {
      await expect(noLots).toBeVisible() // a database with no published lots shows its empty state, never an error
    }
    await page.getByRole('button', { name: 'Clear my choices' }).click()
    await expect(page.getByText('No flavours chosen')).toBeVisible()
  })

  test('never sends prices or producer names to the browser', async ({ page }) => {
    const html = await (await page.request.get('/en/tools/taste')).text()
    for (const field of ['producerName', 'exporterOfRecord', 'set-by-producer'])
      expect(html, field).not.toContain(field)
  })
})

test.describe('origin map and numbers', () => {
  test('the map has a text version and the numbers are in the page text', async ({ page }) => {
    await page.goto('/en')
    await expect(page.getByRole('img', { name: /drawn map of Ethiopia/ })).toBeAttached()
    await expect(page.getByText(/Gera zone: Atoma Wanja Kersa/)).toBeAttached()
    await expect(page.getByText('Southern Ethiopia: Green Spring')).toBeAttached()
    const stats = page.locator('[data-stats]')
    await expect(stats).toContainText('1972')
    await expect(stats).toContainText(String(new Date().getFullYear() - 1972))
    // The certificates line is still waiting on Addis Exporter. A visitor should read that as a question put to
    // them, not as a broken sentence, so the raw bracket is replaced by a marked phrase (M21).
    await expect(stats).toContainText('Awaiting from Addis Exporter')
    await expect(stats).not.toContainText('PLACEHOLDER')
  })

  test('the counter ends on the real number', async ({ page }) => {
    await page.goto('/en')
    await page.locator('[data-stats]').scrollIntoViewIfNeeded()
    await expect(page.locator('[data-stats] dd').first().locator('[aria-hidden=true]')).toHaveText('1972', {
      timeout: 5000,
    })
  })
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('nothing is hidden, nothing moves, and the full route is drawn', async ({ page }) => {
    await page.goto('/en')
    await expect(page.locator('html')).not.toHaveClass(/motion-ok/)
    const any = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)
    expect(any).toBe(0)
    await page.locator('#origin').scrollIntoViewIfNeeded()
    await expect(page.locator('[data-origin-map] svg path[stroke="#b3122e"]').first()).toHaveCSS(
      'stroke-dashoffset',
      '0px',
    )
    const opacity = await page.locator('#what > div').evaluate((el) => getComputedStyle(el).opacity)
    expect(opacity).toBe('1')
  })
})

test.describe('old addresses and the page itself', () => {
  test('home has one h1 that is visible immediately', async ({ page }) => {
    await page.goto('/en')
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('h1')).toHaveCount(1)
  })
})

test('no page outside the legal drafts shows a raw placeholder bracket', async ({ page }) => {
  // The client is shown this site. A sentence still waiting on them reads as a question put to them, not as a
  // bracket that looks like a bug. The privacy and terms drafts are the deliberate exception (legal.spec.ts).
  for (const path of [
    '/en',
    '/en/visits',
    '/en/sample-box',
    '/en/tools/jute-bag',
    '/en/tools/trace-iq',
    '/en/coffee',
  ]) {
    await page.goto(path)
    const body = await page.locator('body').innerText()
    expect(body, path).not.toContain('PLACEHOLDER')
  }
})
