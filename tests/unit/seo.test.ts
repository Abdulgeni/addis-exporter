import { describe, expect, it } from 'vitest'
import { PAGES } from '@/lib/pages'
import {
  alternatesFor,
  articleLd,
  breadcrumbLd,
  buildSitemap,
  languageUrls,
  ldString,
  organizationLd,
  robotsRules,
  socialFor,
  websiteLd,
} from '@/lib/seo'
import { SITES } from '@/lib/sites'

const B = 'https://addisexporter.com'
const now = new Date('2030-01-01T00:00:00Z')

describe('language alternates', () => {
  it('lists every language and x-default (English), on the same page', () => {
    expect(languageUrls('/coffee', B)).toEqual({
      en: `${B}/en/coffee`,
      am: `${B}/am/coffee`,
      om: `${B}/om/coffee`,
      'x-default': `${B}/en/coffee`,
    })
  })
  it('writes the home page without a trailing path', () => {
    expect(alternatesFor('am', '/', B).canonical).toBe(`${B}/am`)
    expect(languageUrls('/', B).om).toBe(`${B}/om`)
  })
  it('makes each language its own canonical address', () => {
    expect(alternatesFor('om', '/about', B).canonical).toBe(`${B}/om/about`)
  })
})

describe('social tags', () => {
  it('describes the page in its own language and names the other two', () => {
    const m = socialFor({ locale: 'am', path: '/about', title: 'About', description: 'd' }, B)
    expect(m.openGraph).toMatchObject({ locale: 'am_ET', url: `${B}/am/about`, alternateLocale: ['en_US', 'om_ET'] })
    expect(m.twitter).toMatchObject({ card: 'summary_large_image', title: 'About' })
  })
  it('points at the brand share image unless the page has its own', () => {
    const plain = socialFor({ locale: 'en', path: '/', title: 'T' }, B)
    expect(plain.openGraph?.images).toEqual([
      { url: `${B}/og/default`, width: 1200, height: 630, alt: 'T | Addis Exporter' },
    ])
    expect(plain.twitter?.images).toEqual([`${B}/og/default`])
    const lot = socialFor({ locale: 'am', path: '/coffee/X-1', title: 'T', image: '/og/lot/X-1' }, B)
    expect(lot.twitter?.images).toEqual([`${B}/og/lot/X-1`])
  })
  it('omits the description when there is none', () => {
    expect(JSON.stringify(socialFor({ locale: 'en', path: '/', title: 'T' }, B))).not.toContain('description')
  })
})

describe('sitemap', () => {
  const map = buildSitemap({
    lots: [{ lotId: 'TOK-1-A', updatedAt: '2029-06-01T00:00:00Z' }],
    posts: [{ slug: 'story', updatedAt: null }],
    now,
    base: B,
  })
  const urls = map.map((e) => e.url)

  it('has every page, site, lot and story in all three languages', () => {
    const listed = PAGES.filter((p) => p.key !== 'portal').length + SITES.length + 1 + 1
    expect(map).toHaveLength(listed * 3)
    for (const l of ['en', 'am', 'om']) {
      expect(urls).toContain(`${B}/${l}`)
      expect(urls).toContain(`${B}/${l}/coffee/TOK-1-A`)
      expect(urls).toContain(`${B}/${l}/journal/story`)
      expect(urls).toContain(`${B}/${l}/sites/${SITES[0].slug}`)
    }
  })
  it('leaves out the sign-in area', () => {
    expect(urls.some((u) => u.includes('/portal'))).toBe(false)
  })
  it('gives each entry its alternates, including x-default', () => {
    const lot = map.find((e) => e.url === `${B}/am/coffee/TOK-1-A`)
    expect(lot?.alternates?.languages).toMatchObject({
      en: `${B}/en/coffee/TOK-1-A`,
      'x-default': `${B}/en/coffee/TOK-1-A`,
    })
  })
  it('uses the lot or story date when there is one, and now otherwise', () => {
    expect(map.find((e) => e.url.endsWith('/en/coffee/TOK-1-A'))?.lastModified).toEqual(
      new Date('2029-06-01T00:00:00Z'),
    )
    expect(map.find((e) => e.url.endsWith('/en/journal/story'))?.lastModified).toEqual(now)
  })
  it('lists no address twice', () => {
    expect(new Set(urls).size).toBe(urls.length)
  })
})

describe('robots', () => {
  it('keeps crawlers out of the admin, the API and the portal and points at the sitemap', () => {
    const r = robotsRules(B)
    expect(r.sitemap).toBe(`${B}/sitemap.xml`)
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules
    expect(rule.disallow).toEqual(['/admin', '/api/', '/*/portal'])
  })
})

describe('structured data', () => {
  it('describes the company only with facts the client published', () => {
    const o = organizationLd(B) as Record<string, unknown>
    expect(o).toMatchObject({
      '@type': 'Organization',
      name: 'Addis Exporter',
      foundingDate: '1972',
      email: 'coffee@addisexporter.com',
    })
    expect(o.telephone).toBe('+251 90 334 0405')
    // No profile URLs are published yet, so none are invented.
    expect(o).not.toHaveProperty('sameAs')
  })
  it('names the website and its three languages', () => {
    expect(websiteLd(B)).toMatchObject({ '@type': 'WebSite', inLanguage: ['en', 'am', 'om'] })
  })
  it('numbers breadcrumb steps from 1 with full addresses', () => {
    const b = breadcrumbLd(
      [
        { name: 'Home', path: '/' },
        { name: 'Coffee', path: '/coffee' },
      ],
      'en',
      B,
    ) as {
      itemListElement: { position: number; item: string }[]
    }
    expect(b.itemListElement.map((i) => [i.position, i.item])).toEqual([
      [1, `${B}/en`],
      [2, `${B}/en/coffee`],
    ])
  })
  it('builds an article with an absolute image address and no empty fields', () => {
    const a = articleLd({ title: 'T', publishedAt: '2029-01-01', image: '/media/x.webp', path: '/journal/t' }, 'en', B)
    expect(a).toMatchObject({ '@type': 'Article', image: `${B}/media/x.webp`, mainEntityOfPage: `${B}/en/journal/t` })
    expect(a).not.toHaveProperty('description')
  })
  it('can never close its own script tag or break the script', () => {
    const s = ldString({
      name: '</script><script>alert(1)</script>',
      sep: `a${String.fromCharCode(0x2028)}b${String.fromCharCode(0x2029)}`,
    })
    expect(s).not.toContain('</script')
    expect(s).not.toContain('<')
    expect(s).not.toContain(String.fromCharCode(0x2028))
    expect(s).not.toContain(String.fromCharCode(0x2029))
    expect(JSON.parse(s).name).toBe('</script><script>alert(1)</script>')
  })
})
