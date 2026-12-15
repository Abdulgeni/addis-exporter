import { getLot } from '@/lib/lots'
import { buildSpecSheet } from '@/lib/spec-pdf'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ lotId: string }> }) {
  const { lotId } = await params
  if (!/^[A-Za-z0-9-]{3,40}$/.test(lotId)) return new Response('Not found', { status: 404 })
  // The sheet is always English: it uses the standard PDF fonts, which hold Latin text only.
  const lot = await getLot('en', lotId)
  if (!lot) return new Response('Not found', { status: 404 })
  const bytes = await buildSpecSheet(lot)
  return new Response(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="addis-exporter-${lot.lotId}.pdf"`,
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  })
}
