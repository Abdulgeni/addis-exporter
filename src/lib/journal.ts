import config from '@payload-config'
import { getPayload } from 'payload'
import type { Locale } from '@/i18n/routing'

export type JournalPost = {
  id: number | string
  slug: string
  title: string
  excerpt: string | null
  body: unknown
  publishedAt: string | null
  heroUrl: string | null
  heroAlt: string | null
}

type Raw = {
  id: number | string
  slug: string
  title?: string | null
  excerpt?: string | null
  body?: unknown
  publishedAt?: string | null
  heroPhoto?: { url?: string | null; alt?: string | null } | number | string | null
}

function shape(p: Raw): JournalPost {
  const hero = typeof p.heroPhoto === 'object' && p.heroPhoto ? p.heroPhoto : null
  return {
    id: p.id,
    slug: p.slug,
    title: p.title ?? '',
    excerpt: p.excerpt ?? null,
    body: p.body ?? null,
    publishedAt: p.publishedAt ?? null,
    heroUrl: hero?.url ?? null,
    heroAlt: hero?.alt ?? null,
  }
}

/**
 * Published articles only. Reads go through Payload access control (overrideAccess: false) so a draft can never leak,
 * and any database failure yields an empty list: the page then shows its empty state instead of an error.
 */
export async function getPosts(locale: Locale): Promise<JournalPost[]> {
  try {
    const payload = await getPayload({ config })
    const res = await payload.find({
      collection: 'posts',
      locale,
      fallbackLocale: 'en',
      where: { published: { equals: true } },
      sort: '-publishedAt',
      limit: 50,
      depth: 1,
      overrideAccess: false,
    })
    return (res.docs as unknown as Raw[]).map(shape)
  } catch {
    return []
  }
}

export async function getPost(locale: Locale, slug: string): Promise<JournalPost | null> {
  try {
    const payload = await getPayload({ config })
    const res = await payload.find({
      collection: 'posts',
      locale,
      fallbackLocale: 'en',
      where: { and: [{ slug: { equals: slug } }, { published: { equals: true } }] },
      limit: 1,
      depth: 1,
      overrideAccess: false,
    })
    const doc = res.docs[0] as unknown as Raw | undefined
    return doc ? shape(doc) : null
  } catch {
    return null
  }
}
