import { getPost } from '@/lib/journal'
import { ogResponse } from '@/lib/og'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPost('en', slug)
  if (!post) return ogResponse({ kicker: 'Journal', title: 'Addis Exporter' })
  return ogResponse({ kicker: 'Journal', title: post.title, subtitle: post.excerpt ?? undefined })
}
