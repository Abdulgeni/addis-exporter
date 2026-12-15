import { ogResponse } from '@/lib/og'
import { SITES } from '@/lib/sites'

export const dynamic = 'force-static'

export function generateStaticParams() {
  return SITES.map((s) => ({ site: s.slug }))
}

export async function GET(_req: Request, { params }: { params: Promise<{ site: string }> }) {
  const { site } = await params
  const s = SITES.find((x) => x.slug === site)
  if (!s) return ogResponse({ kicker: 'Sites', title: 'Addis Exporter' })
  return ogResponse({ kicker: s.kind, title: s.name, subtitle: s.place })
}
