import type { Payload } from 'payload'
import type { Reading } from '@/lib/portal'
import type { SessionUser } from '@/lib/session'

// Every query here runs as the signed-in person with access rules switched ON (overrideAccess: false). The rules in the
// collections, not this file, decide what is visible; these loaders only ask for it.

const idOf = (v: unknown): number | null => {
  if (typeof v === 'number') return v
  if (v && typeof v === 'object' && typeof (v as { id?: unknown }).id === 'number') return (v as { id: number }).id
  return null
}

const as = (user: SessionUser) => ({ user: { ...user, collection: 'users' } as never, overrideAccess: false })

export type ContractRow = { id: number; reference: string; status: string; lotIds: string[]; lotCount: number }
export type ShipmentRow = {
  id: number
  deviceId: string
  route: string
  status: string
  contract: number | null
  latest: Reading | null
}
export type RequestRow = {
  id: number
  ref: string
  createdAt: string
  status: string
  detail: string
  confirmedDate?: string | null
}

export type BuyerOverview = {
  contracts: ContractRow[]
  shipments: ShipmentRow[]
  samples: RequestRow[]
  visits: RequestRow[]
  quotes: RequestRow[]
}

export async function loadBuyerOverview(payload: Payload, user: SessionUser): Promise<BuyerOverview> {
  const ctx = as(user)
  const [contracts, shipments, samples, visits, quotes] = await Promise.all([
    payload.find({ collection: 'contracts', depth: 1, limit: 50, sort: '-createdAt', ...ctx }),
    payload.find({ collection: 'shipments', depth: 0, limit: 50, sort: '-createdAt', ...ctx }),
    payload.find({ collection: 'sample-requests', depth: 1, limit: 20, sort: '-createdAt', ...ctx }),
    payload.find({ collection: 'visit-requests', depth: 0, limit: 20, sort: '-createdAt', ...ctx }),
    payload.find({ collection: 'quote-requests', depth: 0, limit: 20, sort: '-createdAt', ...ctx }),
  ])

  const latest = await Promise.all(
    shipments.docs.map(async (s) => {
      const r = await payload.find({
        collection: 'readings',
        where: { shipment: { equals: s.id } },
        sort: '-at',
        limit: 1,
        depth: 0,
        ...ctx,
      })
      return (r.docs[0] as unknown as Reading | undefined) ?? null
    }),
  )

  return {
    contracts: contracts.docs.map((c) => {
      const lots = (c.lots ?? []) as unknown[]
      return {
        id: c.id as number,
        reference: c.reference as string,
        status: (c.status as string) ?? 'draft',
        // A lot the buyer may not read yet stays an id and is only counted, never named.
        lotIds: lots.flatMap((l) =>
          l && typeof l === 'object' ? [String((l as { lotId?: string }).lotId ?? '')] : [],
        ),
        lotCount: lots.length,
      }
    }),
    shipments: shipments.docs.map((s, i) => ({
      id: s.id as number,
      deviceId: s.deviceId as string,
      route: (s.route as string) ?? '',
      status: (s.status as string) ?? 'planned',
      contract: idOf(s.contract),
      latest: latest[i],
    })),
    samples: samples.docs.map((d) => ({
      id: d.id as number,
      ref: `SR-${d.id}`,
      createdAt: d.createdAt as string,
      status: (d.status as string) ?? 'pending',
      detail: `${((d.items ?? []) as unknown[]).length}`,
    })),
    visits: visits.docs.map((d) => ({
      id: d.id as number,
      ref: `VR-${d.id}`,
      createdAt: d.createdAt as string,
      status: (d.status as string) ?? 'pending',
      detail: String(d.session ?? ''),
      confirmedDate: (d.confirmedDate as string | null | undefined) ?? null,
    })),
    quotes: quotes.docs.map((d) => ({
      id: d.id as number,
      ref: `QR-${d.id}`,
      createdAt: d.createdAt as string,
      status: (d.status as string) ?? 'pending',
      detail: String(d.type ?? ''),
    })),
  }
}

export type ProducerLotRow = {
  id: number
  lotId: string
  name: string
  process: string
  score: number | null
  bags: number | null
  status: string
  published: boolean
  signOffStatus: string
}
export type ProducerOverview = {
  producer: { name: string; collective: string; showName: boolean; consentOnFile: boolean } | null
  lots: ProducerLotRow[]
}

export async function loadProducerOverview(payload: Payload, user: SessionUser): Promise<ProducerOverview> {
  const pid = idOf(user.producer)
  if (pid == null) return { producer: null, lots: [] }
  const ctx = as(user)
  const [producer, lots] = await Promise.all([
    payload.findByID({ collection: 'producers', id: pid, depth: 0, ...ctx }).catch(() => null),
    payload.find({
      collection: 'lots',
      where: { producer: { equals: pid } },
      depth: 0,
      limit: 100,
      sort: 'lotId',
      locale: 'en',
      ...ctx,
    }),
  ])
  return {
    producer: producer
      ? {
          name: producer.name as string,
          collective: (producer.collective as string) ?? '',
          showName: Boolean(producer.showName),
          consentOnFile: Boolean(producer.consentOnFile),
        }
      : null,
    lots: lots.docs.map((l) => ({
      id: l.id as number,
      lotId: l.lotId as string,
      name: (l.name as string) ?? '',
      process: (l.process as string) ?? '',
      score: (l.score as number | null) ?? null,
      bags: (l.bags as number | null) ?? null,
      status: (l.status as string) ?? 'available',
      published: Boolean(l.published),
      signOffStatus: (l.signOffStatus as string) ?? 'draft',
    })),
  }
}

export const MAX_PORTAL_READINGS = 5000

export type ShipmentDetail = {
  id: number
  deviceId: string
  route: string
  status: string
  contractRef: string
  readings: Reading[]
  truncated: boolean
}

/** One shipment and its readings in time order, or `null` when it does not exist or is not this buyer's. */
export async function loadShipment(payload: Payload, user: SessionUser, id: number): Promise<ShipmentDetail | null> {
  const ctx = as(user)
  const s = await payload.findByID({ collection: 'shipments', id, depth: 1, ...ctx }).catch(() => null)
  if (!s) return null
  const r = await payload.find({
    collection: 'readings',
    where: { shipment: { equals: id } },
    sort: 'at',
    limit: MAX_PORTAL_READINGS,
    depth: 0,
    pagination: true,
    ...ctx,
  })
  const contract = s.contract && typeof s.contract === 'object' ? (s.contract as { reference?: string }) : null
  return {
    id: s.id as number,
    deviceId: s.deviceId as string,
    route: (s.route as string) ?? '',
    status: (s.status as string) ?? 'planned',
    contractRef: contract?.reference ?? '',
    readings: r.docs.map((d) => ({
      at: d.at as string,
      temperatureC: (d.temperatureC as number | null) ?? null,
      humidityRH: (d.humidityRH as number | null) ?? null,
      lat: (d.lat as number | null) ?? null,
      lng: (d.lng as number | null) ?? null,
    })),
    truncated: r.totalDocs > MAX_PORTAL_READINGS,
  }
}
