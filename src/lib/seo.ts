import type { Metadata, MetadataRoute } from 'next'
import { routing } from '@/i18n/routing'
import { CONTACT } from './contact'
import { PAGES } from './pages'
import { SITES } from './sites'

const LOCALE_TAG: Record<string, string> = { en: 'en_US', am: 'am_ET', om: 'om_ET' }

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')

/** `/coffee` for a page, '' for the home page. */
const suffix = (path: string) => (path === '/' ? '' : path)

/** The same page in every language, plus x-default (English), as search engines want them listed. */
export function languageUrls(path: string, base = siteUrl()): Record<string, string> {
  const urls = Object.fromEntries(routing.locales.map((l) => [l, `${base}/${l}${suffix(path)}`]))
  return { ...urls, 'x-default': urls.en }
}

export function alternatesFor(locale: string, path: string, base = siteUrl()): NonNullable<Metadata['alternates']> {
  return { canonical: `${base}/${locale}${suffix(path)}`, languages: languageUrls(path, base) }
}

type Social = {
  locale: string
  path: string
  title: string
  description?: string
  type?: 'website' | 'article'
  /** Share image path under /og, such as /og/lot/TOK-1-A. The brand card is used when none is given. */
  image?: string
}

/** Open Graph and Twitter card fields. The share image itself comes from the opengraph-image files. */
export function socialFor(
  { locale, path, title, description, type = 'website', image = '/og/default' }: Social,
  base = siteUrl(),
): Metadata {
  const images = [{ url: `${base}${image}`, width: 1200, height: 630, alt: `${title} | Addis Exporter` }]
  return {
    openGraph: {
      type,
      siteName: 'Addis Exporter',
      title,
      ...(description ? { description } : {}),
      url: `${base}/${locale}${suffix(path)}`,
      locale: LOCALE_TAG[locale] ?? 'en_US',
      alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => LOCALE_TAG[l]),
      images,
    },
    twitter: { card: 'summary_large_image', title, ...(description ? { description } : {}), images: [images[0].url] },
  }
}

// Pages that are not for search: the sign-in area. Everything else in PAGES is listed.
const NOT_LISTED = new Set(['portal'])

export type SitemapInput = {
  lots: { lotId: string; updatedAt?: string | null }[]
  posts: { slug: string; updatedAt?: string | null }[]
  now: Date
  base?: string
}

export function buildSitemap({ lots, posts, now, base = siteUrl() }: SitemapInput): MetadataRoute.Sitemap {
  const items: { path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly'; at: Date }[] = [
    ...PAGES.filter((p) => !NOT_LISTED.has(p.key)).map((p) => ({
      path: p.path,
      priority: p.path === '/' ? 1 : p.nav ? 0.8 : 0.5,
      changeFrequency: (p.path === '/coffee' || p.path === '/journal' ? 'weekly' : 'monthly') as 'weekly' | 'monthly',
      at: now,
    })),
    ...SITES.map((s) => ({ path: `/sites/${s.slug}`, priority: 0.6, changeFrequency: 'monthly' as const, at: now })),
    ...lots.map((l) => ({
      path: `/coffee/${l.lotId}`,
      priority: 0.7,
      changeFrequency: 'weekly' as const,
      at: l.updatedAt ? new Date(l.updatedAt) : now,
    })),
    ...posts.map((p) => ({
      path: `/journal/${p.slug}`,
      priority: 0.6,
      changeFrequency: 'monthly' as const,
      at: p.updatedAt ? new Date(p.updatedAt) : now,
    })),
  ]
  return items.flatMap((i) =>
    routing.locales.map((locale) => ({
      url: `${base}/${locale}${suffix(i.path)}`,
      lastModified: i.at,
      changeFrequency: i.changeFrequency,
      priority: i.priority,
      alternates: { languages: languageUrls(i.path, base) },
    })),
  )
}

export function robotsRules(base = siteUrl()): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/*/portal'] }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}

// ---- structured data (schema.org JSON-LD) -------------------------------------------------------------------------

export type JsonLd = Record<string, unknown>

/** Facts as the client has published them. Nothing here is guessed: unknown details are left out, not invented. */
export function organizationLd(base = siteUrl()): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${base}/#organization`,
    name: 'Addis Exporter',
    url: `${base}/`,
    logo: `${base}/brand/logo.svg`,
    foundingDate: '1972',
    email: CONTACT.email,
    telephone: CONTACT.phone,
    address: { '@type': 'PostalAddress', addressLocality: 'Addis Ababa', addressCountry: 'ET' },
  }
}

export function websiteLd(base = siteUrl()): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    url: `${base}/`,
    name: 'Addis Exporter',
    publisher: { '@id': `${base}/#organization` },
    inLanguage: [...routing.locales],
  }
}

export function breadcrumbLd(items: { name: string; path: string }[], locale: string, base = siteUrl()): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${base}/${locale}${suffix(it.path)}`,
    })),
  }
}

export function articleLd(
  a: { title: string; description?: string | null; publishedAt?: string | null; image?: string | null; path: string },
  locale: string,
  base = siteUrl(),
): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    ...(a.description ? { description: a.description } : {}),
    ...(a.publishedAt ? { datePublished: a.publishedAt } : {}),
    ...(a.image ? { image: a.image.startsWith('http') ? a.image : `${base}${a.image}` } : {}),
    inLanguage: locale,
    mainEntityOfPage: `${base}/${locale}${suffix(a.path)}`,
    author: { '@id': `${base}/#organization` },
    publisher: { '@id': `${base}/#organization` },
  }
}

const LINE_SEP = String.fromCharCode(0x2028)
const PARA_SEP = String.fromCharCode(0x2029)

/** JSON for a <script> tag: a "<" can never close the tag early, and the two Unicode line separators cannot break it. */
export const ldString = (data: JsonLd | JsonLd[]) =>
  JSON.stringify(data).replace(/</g, '\\u003c').split(LINE_SEP).join('\\u2028').split(PARA_SEP).join('\\u2029')
