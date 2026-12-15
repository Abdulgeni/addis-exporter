import type { MetadataRoute } from 'next'
import { getPosts } from '@/lib/journal'
import { getLots } from '@/lib/lots'
import { parseFilters } from '@/lib/offer'
import { buildSitemap } from '@/lib/seo'

// Built on request and cached for an hour: published lots and stories appear without a deploy.
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ lots }, posts] = await Promise.all([getLots('en', parseFilters({})), getPosts('en')])
  return buildSitemap({
    lots: lots.map((l) => ({ lotId: l.lotId })),
    posts: posts.map((p) => ({ slug: p.slug, updatedAt: p.publishedAt })),
    now: new Date(),
  })
}
