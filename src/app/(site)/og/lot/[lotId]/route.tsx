import { getLot } from '@/lib/lots'
import { ogResponse } from '@/lib/og'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ lotId: string }> }) {
  const { lotId } = await params
  // Read through the same access rules as the page: an unpublished or unknown lot gets the plain brand card.
  const lot = /^[A-Za-z0-9-]{3,40}$/.test(lotId) ? await getLot('en', lotId) : null
  if (!lot) return ogResponse({ kicker: 'Coffee', title: 'Addis Exporter' })
  return ogResponse({
    kicker: `Lot ${lot.lotId}`,
    title: lot.name,
    subtitle: [lot.process, lot.score ? `${lot.score} points` : null].filter(Boolean).join(' · '),
    tag: lot.illustrative ? 'Illustrative lot' : undefined,
  })
}
