import config from '@payload-config'
import { getPayload } from 'payload'
import { allow, clientKey } from '@/lib/rate-limit'
import { buildIcs } from '@/lib/visit-ics'
import { tokenMatches } from '@/lib/visit-service'

export const dynamic = 'force-dynamic'

// The calendar file is private to whoever holds the long random link from the confirmation email.
// Every failure looks the same (404), so the link cannot be used to find out which requests exist.
const notFound = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } })

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!allow(`ics:${clientKey(req.headers)}`, 30, 60_000)) {
    return new Response('Too many requests', { status: 429, headers: { 'Cache-Control': 'no-store' } })
  }
  const { id } = await params
  const token = new URL(req.url).searchParams.get('t') ?? ''
  if (!/^\d{1,9}$/.test(id) || !/^[0-9a-f]{48}$/.test(token)) return notFound()

  try {
    const payload = await getPayload({ config })
    const doc = (await payload
      .findByID({ collection: 'visit-requests', id: Number(id), depth: 0, overrideAccess: true })
      .catch(() => null)) as null | (Parameters<typeof buildIcs>[0] & { icsToken?: string | null })
    if (!doc || !tokenMatches(token, doc.icsToken)) return notFound()
    return new Response(buildIcs(doc), {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="addis-exporter-visit-VR-${doc.id}.ics"`,
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex',
      },
    })
  } catch {
    return notFound()
  }
}
