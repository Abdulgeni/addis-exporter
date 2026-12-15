import { expect, test } from '@playwright/test'
import { PAGES } from '../../src/lib/pages'
import { SITES } from '../../src/lib/sites'

const LOCALES = ['en', 'am', 'om'] as const
const listed = PAGES.filter((p) => p.key !== 'portal')
const urlOf = (locale: string, path: string) => `/${locale}${path === '/' ? '' : path}`

test('robots.txt keeps crawlers out of private areas and names the sitemap', async ({ request }) => {
  const res = await request.get('/robots.txt')
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toContain('text/plain')
  const body = await res.text()
  for (const line of ['Disallow: /admin', 'Disallow: /api/', 'Disallow: /*/portal', '/sitemap.xml']) {
    expect(body).toContain(line)
  }
})

test('the sitemap lists every page in every language with alternates and leaves out the portal', async ({
  request,
}) => {
  const res = await request.get('/sitemap.xml')
  expect(res.status()).toBe(200)
  const xml = await res.text()
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  for (const l of LOCALES) {
    for (const p of listed)
      expect(
        locs.some((u) => u.endsWith(urlOf(l, p.path))),
        `${l} ${p.path}`,
      ).toBe(true)
    for (const s of SITES) expect(locs.some((u) => u.endsWith(`/${l}/sites/${s.slug}`))).toBe(true)
  }
  expect(locs.some((u) => u.includes('/portal'))).toBe(false)
  expect(locs.length).toBe(new Set(locs).size)
  expect(xml).toContain('hreflang="x-default"')
})

test.describe('every page says what it is, in the head', () => {
  for (const p of listed) {
    test(`${p.path}: canonical, language links, social tags, structured data`, async ({ page }) => {
      const url = urlOf('am', p.path)
      await page.goto(url)
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      expect(canonical).toMatch(new RegExp(`${url.replace(/\//g, '\\/')}$`))
      for (const l of [...LOCALES, 'x-default']) {
        await expect(page.locator(`link[rel="alternate"][hreflang="${l}"]`)).toHaveCount(1)
      }
      expect(await page.locator('link[rel="alternate"][hreflang="x-default"]').getAttribute('href')).toMatch(
        new RegExp(`${urlOf('en', p.path).replace(/\//g, '\\/')}$`),
      )
      expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toMatch(/^https?:\/\/.+\/og\//)
      await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'am_ET')
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
      await expect(page.locator('meta[property="og:title"]')).toHaveCount(1)

      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
      expect(blocks.length).toBeGreaterThan(0)
      const types = blocks.flatMap((b) => {
        const data = JSON.parse(b) // throws if the structured data is not valid JSON
        return (Array.isArray(data) ? data : [data]).map((d) => d['@type'])
      })
      if (p.path === '/') expect(types).toEqual(expect.arrayContaining(['Organization', 'WebSite']))
      else expect(types).toContain('BreadcrumbList')
    })
  }
})

test('the sign-in pages are marked noindex', async ({ request }) => {
  for (const url of ['/en/portal', '/en/portal/forgot', '/en/portal/reset']) {
    expect(await (await request.get(url)).text(), url).toMatch(/<meta name="robots" content="noindex, nofollow"/)
  }
})

test.describe('share images', () => {
  async function png(request: import('@playwright/test').APIRequestContext, url: string) {
    const res = await request.get(url)
    expect(res.status(), url).toBe(200)
    expect(res.headers()['content-type'], url).toBe('image/png')
    expect(res.headers()['cache-control'], url).toContain('s-maxage')
    const body = await res.body()
    expect(body.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
    return { width: body.readUInt32BE(16), height: body.readUInt32BE(20), bytes: body.length }
  }

  test('the brand card and each washing station card are 1200 by 630', async ({ request }) => {
    for (const url of ['/og/default', `/og/site/${SITES[0].slug}`]) {
      expect(await png(request, url)).toMatchObject({ width: 1200, height: 630 })
    }
  })

  test('an unknown or unpublished lot gets the brand card, never an error or a leak', async ({ request }) => {
    expect(await png(request, '/og/lot/NOT-A-LOT')).toMatchObject({ width: 1200, height: 630 })
    expect(await png(request, '/og/lot/..%2F..%2Fetc')).toMatchObject({ width: 1200, height: 630 })
    expect(await png(request, '/og/post/no-such-story')).toMatchObject({ width: 1200, height: 630 })
  })

  test('a lot page points at its own card', async ({ page, request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text()
    const lot = /\/en\/coffee\/([A-Za-z0-9-]{3,40})<\/loc>/.exec(sitemap)?.[1]
    test.skip(!lot, 'no published lots in this database')
    await page.goto(`/en/coffee/${lot}`)
    expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toMatch(
      new RegExp(`/og/lot/${lot}$`),
    )
  })
})
