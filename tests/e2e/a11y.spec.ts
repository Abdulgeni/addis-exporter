import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { PAGES } from '../../src/lib/pages'
import { SITES } from '../../src/lib/sites'

// Automated WCAG 2.2 AA checks. axe finds roughly a third of real problems (missing names, contrast, bad ARIA, tiny
// targets); the keyboard and motion checks below cover what a rule engine cannot. A person still has to listen to it
// with a screen reader before launch (see docs/HARDENING.md).
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
const LOCALES = ['en', 'am', 'om'] as const

const paths = [
  ...PAGES.map((p) => (p.path === '/' ? '' : p.path)),
  ...SITES.map((s) => `/sites/${s.slug}`),
  '/portal/forgot',
  '/portal/reset',
]

function describeViolations(v: { id: string; help: string; nodes: { target: unknown; failureSummary?: string }[] }[]) {
  return v
    .map(
      (x) =>
        `${x.id}: ${x.help}\n${x.nodes.map((n) => `   ${JSON.stringify(n.target)}  ${n.failureSummary?.split('\n')[1] ?? ''}`).join('\n')}`,
    )
    .join('\n')
}

async function scan(page: Page) {
  // Let the entrance animations settle: axe reads colours mid-fade otherwise and reports contrast that nobody sees.
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(600)
  return new AxeBuilder({ page }).withTags(TAGS).analyze()
}

for (const locale of LOCALES) {
  test.describe(`axe ${locale}`, () => {
    for (const p of [...new Set(paths)]) {
      const url = `/${locale}${p}`
      test(`no violations on ${url}`, async ({ page }) => {
        const res = await page.goto(url)
        expect(res?.status(), url).toBeLessThan(500)
        const { violations } = await scan(page)
        expect(violations, describeViolations(violations)).toEqual([])
      })
    }
  })
}

test('the not-found page has no violations', async ({ page }) => {
  const res = await page.goto('/en/no-such-page')
  expect(res?.status()).toBe(404)
  const { violations } = await scan(page)
  expect(violations, describeViolations(violations)).toEqual([])
})

test('the mobile menu, once open, has no violations', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only')
  await page.goto('/en')
  await page.getByText('Menu').click()
  const { violations } = await scan(page)
  expect(violations, describeViolations(violations)).toEqual([])
})

test('forms showing their error messages have no violations', async ({ page }) => {
  await page.goto('/en/portal')
  await page.getByRole('button', { name: /sign in/i }).click()
  const { violations } = await scan(page)
  expect(violations, describeViolations(violations)).toEqual([])
})

test('a skip link is the first stop and moves focus to the content', async ({ page }) => {
  await page.goto('/en/about')
  await page.keyboard.press('Tab')
  const first = page.locator(':focus')
  await expect(first).toHaveAttribute('href', /#/)
  await expect(first).toBeVisible()
  await page.keyboard.press('Enter')
  const target = await page.evaluate(() => location.hash.slice(1))
  expect(target).not.toBe('')
  await expect(page.locator(`#${target}`)).toBeAttached()
})

test('a focused control is never hidden behind the sticky header (2.4.11)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'tab order is walked on desktop; the same CSS applies on mobile')
  await page.goto('/en/coffee')
  const hidden: string[] = []
  for (let i = 0; i < 45; i++) {
    await page.keyboard.press('Tab')
    const r = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      if (!el || el === document.body) return null
      const b = el.getBoundingClientRect()
      const x = Math.min(Math.max(b.left + b.width / 2, 0), innerWidth - 1)
      const y = Math.min(Math.max(b.top + Math.min(b.height / 2, 6), 0), innerHeight - 1)
      const top = document.elementFromPoint(x, y)
      return {
        name: `${el.tagName.toLowerCase()} ${(el.textContent ?? '').trim().slice(0, 30)}`,
        covered: !!top && top !== el && !el.contains(top) && !top.contains(el),
        coveredBy: top ? `${top.tagName.toLowerCase()}.${String(top.className).slice(0, 40)}` : '',
        inView: b.bottom > 0 && b.top < innerHeight,
      }
    })
    if (r?.inView && r.covered) hidden.push(`${r.name} (under ${r.coveredBy})`)
  }
  expect(hidden).toEqual([])
})

test('every control that can take focus shows a visible focus indicator', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop keyboard walk')
  await page.goto('/en/contact')
  const bad: string[] = []
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab')
    const r = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      if (!el || el === document.body) return null
      const s = getComputedStyle(el)
      const outline = s.outlineStyle !== 'none' && Number.parseFloat(s.outlineWidth) >= 2
      const shadow = s.boxShadow !== 'none'
      return {
        name: `${el.tagName.toLowerCase()} ${(el.textContent ?? el.getAttribute('aria-label') ?? '').trim().slice(0, 30)}`,
        ok: outline || shadow,
      }
    })
    if (r && !r.ok) bad.push(r.name)
  }
  expect(bad).toEqual([])
})

test('with reduced motion asked for, nothing keeps animating', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.goto('/en')
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(800)
  const running = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a.playState === 'running')
      .map(
        (a) =>
          ((a as CSSAnimation).animationName ?? a.constructor.name) +
          ' on ' +
          ((a.effect as KeyframeEffect | null)?.target as Element | null)?.tagName,
      )
      .slice(0, 8),
  )
  const videos = await page.evaluate(() => [...document.querySelectorAll('video')].filter((v) => !v.paused).length)
  await ctx.close()
  expect(running).toEqual([])
  expect(videos).toBe(0)
})

test('text can be enlarged to 200% without losing content or scrolling sideways (1.4.4, 1.4.10)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'covered by the mobile project at its native width')
  await page.setViewportSize({ width: 320, height: 640 })
  for (const url of ['/en', '/en/coffee', '/en/contact', '/en/sample-box']) {
    await page.goto(url)
    await page.waitForLoadState('networkidle')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, `${url} scrolls sideways at 320px`).toBeLessThanOrEqual(1)
  }
})
