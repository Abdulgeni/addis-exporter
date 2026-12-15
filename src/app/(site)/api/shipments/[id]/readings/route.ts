import config from '@payload-config'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

const headers = { 'Cache-Control': 'private, no-store' }
const MAX_ROWS = 5000 // 90 days at 48 a day is 4,320

function isoOrNull(v: string | null): string | null | undefined {
  if (v === null) return undefined
  const t = Date.parse(v)
  return Number.isNaN(t) ? null : new Date(t).toISOString()
}

// Readings of one shipment, for the buyer on its contract (or an admin). Access is decided by the collection rules,
// so a buyer asking for someone else's shipment gets the same 404 as for one that does not exist.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  if (!/^\d{1,9}$/.test(id)) return Response.json({ error: 'not-found' }, { status: 404, headers })

  const url = new URL(req.url)
  const from = isoOrNull(url.searchParams.get('from'))
  const to = isoOrNull(url.searchParams.get('to'))
  if (from === null || to === null) return Response.json({ error: 'invalid-date' }, { status: 400, headers })

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  if (!user) return Response.json({ error: 'sign-in-required' }, { status: 401, headers })

  const shipment = await payload.find({
    collection: 'shipments',
    where: { id: { equals: Number(id) } },
    limit: 1,
    depth: 0,
    user,
    overrideAccess: false,
  })
  if (!shipment.docs[0]) return Response.json({ error: 'not-found' }, { status: 404, headers })

  const and: Record<string, unknown>[] = [{ shipment: { equals: Number(id) } }]
  if (from) and.push({ at: { greater_than_equal: from } })
  if (to) and.push({ at: { less_than_equal: to } })
  const rows = await payload.find({
    collection: 'readings',
    where: { and } as never,
    sort: 'at',
    limit: MAX_ROWS,
    pagination: false,
    depth: 0,
    user,
    overrideAccess: false,
  })
  return Response.json(
    {
      deviceId: shipment.docs[0].deviceId,
      readings: rows.docs.map((r) => ({
        at: r.at,
        temperatureC: r.temperatureC ?? null,
        humidityRH: r.humidityRH ?? null,
        lat: r.lat ?? null,
        lng: r.lng ?? null,
      })),
    },
    { headers },
  )
}
