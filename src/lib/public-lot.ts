import { FLAVOUR_AXES, LOT_STATUSES } from './constants'
import type { PublicLot } from './offer'

type Media =
  | { url?: string | null; alt?: string | null; width?: number | null; height?: number | null }
  | number
  | string
  | null
  | undefined
export type RawLot = {
  id: number | string
  lotId: string
  name?: string | null
  process: string
  grade?: string | null
  score?: number | null
  elevation?: string | null
  harvest?: string | null
  notes?: { note?: string | null }[] | null
  moisture?: number | null
  waterActivity?: number | null
  bags?: number | null
  bagType?: string | null
  status?: string | null
  sampleAvailable?: boolean | null
  isTokuma?: boolean | null
  exporterOfRecord?: string | null
  pricing?: string | null
  illustrative?: boolean | null
  flavourProfile?: Record<string, number | null | undefined> | null
  site?: { name?: string | null; photos?: Media[] | null } | number | string | null
  producer?: { name?: string | null } | number | string | null
  photo?: Media
}

const obj = <T extends object>(v: T | number | string | null | undefined): T | null =>
  v && typeof v === 'object' ? v : null

function photoOf(m: Media): PublicLot['photo'] {
  const o = obj(m)
  return o?.url && o.width && o.height ? { url: o.url, alt: o.alt ?? '', width: o.width, height: o.height } : null
}

export function toPublicLot(r: RawLot): PublicLot {
  const site = obj(r.site)
  const producer = obj(r.producer)
  const status = (LOT_STATUSES as readonly string[]).includes(r.status ?? '')
    ? (r.status as PublicLot['status'])
    : 'available'
  const isTokuma = Boolean(r.isTokuma)
  return {
    id: r.id,
    lotId: r.lotId,
    name: r.name ?? r.lotId,
    process: r.process,
    grade: r.grade ?? null,
    score: r.score ?? null,
    elevation: r.elevation ?? null,
    harvest: r.harvest ?? null,
    notes: (r.notes ?? []).map((n) => n.note ?? '').filter(Boolean),
    moisture: r.moisture ?? null,
    waterActivity: r.waterActivity ?? null,
    bags: r.bags ?? null,
    bagType: r.bagType ?? null,
    status,
    sampleAvailable: Boolean(r.sampleAvailable),
    isTokuma,
    // Tokuma lots: the producer is exporter of record, whatever the stored value says.
    exporterOfRecord: isTokuma ? 'producer' : ((r.exporterOfRecord as PublicLot['exporterOfRecord']) ?? 'to-verify'),
    pricing: isTokuma ? 'set-by-producer' : ((r.pricing as PublicLot['pricing']) ?? 'on-request'),
    illustrative: r.illustrative !== false,
    flavour: Object.fromEntries(FLAVOUR_AXES.map((a) => [a, r.flavourProfile?.[a] ?? null])) as PublicLot['flavour'],
    siteName: site?.name ?? null,
    producerName: producer?.name ?? null,
    photo: photoOf(r.photo) ?? photoOf(site?.photos?.[0]),
  }
}
