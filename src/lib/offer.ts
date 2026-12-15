import { z } from '@/lib/zod'
import { type FLAVOUR_AXES, LOT_STATUSES, PROCESSES, PRODUCER_SET_PRICE } from './constants'

/**
 * The shape the public pages and the spec-sheet PDF work with. It is built from a Payload lot that was read WITH
 * access control, so a producer's name is here only when consent is on file and the producer chose to show it.
 */
export type PublicLot = {
  id: number | string
  lotId: string
  name: string
  process: string
  grade: string | null
  score: number | null
  elevation: string | null
  harvest: string | null
  notes: string[]
  moisture: number | null
  waterActivity: number | null
  bags: number | null
  bagType: string | null
  status: (typeof LOT_STATUSES)[number]
  sampleAvailable: boolean
  isTokuma: boolean
  exporterOfRecord: 'producer' | 'addis-exporter' | 'to-verify'
  pricing: 'set-by-producer' | 'on-request'
  illustrative: boolean
  flavour: Record<(typeof FLAVOUR_AXES)[number], number | null>
  siteName: string | null
  producerName: string | null
  photo: { url: string; alt: string; width: number; height: number } | null
}

// A value can be "a,b" (a shared link) or repeated keys (a plain HTML form): both are read the same way.
const csv = (v: unknown): string[] =>
  Array.isArray(v) ? v.flatMap(csv) : typeof v === 'string' ? v.split(',').filter(Boolean) : []

/** Filters live in the URL so a filtered list can be shared: ?process=Natural,Washed&minScore=86&sort=score */
export const FilterSchema = z.object({
  process: z.array(z.enum(PROCESSES)).default([]),
  status: z.array(z.enum(LOT_STATUSES)).default([]),
  minScore: z.number().min(0).max(100).optional(),
  sampleOnly: z.boolean().default(false),
  tokuma: z.boolean().default(false),
  sort: z.enum(['score', 'name', 'bags']).default('score'),
})
export type Filters = z.infer<typeof FilterSchema>

type Raw = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/** Never throws: anything unreadable in the URL is ignored, so a bad link still opens the full list. */
export function parseFilters(raw: Raw): Filters {
  const cand = {
    process: csv(raw.process).filter((p) => (PROCESSES as readonly string[]).includes(p)),
    status: csv(raw.status).filter((p) => (LOT_STATUSES as readonly string[]).includes(p)),
    minScore: one(raw.minScore) !== undefined && one(raw.minScore) !== '' ? Number(one(raw.minScore)) : undefined,
    sampleOnly: one(raw.sampleOnly) === '1',
    tokuma: one(raw.tokuma) === '1',
    sort: one(raw.sort),
  }
  const ok = FilterSchema.safeParse(cand)
  if (ok.success) return ok.data
  return FilterSchema.parse({
    process: cand.process,
    status: cand.status,
    sampleOnly: cand.sampleOnly,
    tokuma: cand.tokuma,
  })
}

export function filtersToQuery(f: Filters): string {
  const p = new URLSearchParams()
  if (f.process.length) p.set('process', f.process.join(','))
  if (f.status.length) p.set('status', f.status.join(','))
  if (f.minScore !== undefined) p.set('minScore', String(f.minScore))
  if (f.sampleOnly) p.set('sampleOnly', '1')
  if (f.tokuma) p.set('tokuma', '1')
  if (f.sort !== 'score') p.set('sort', f.sort)
  return p.toString()
}

/** Payload `where` for the filters. Published-only is added here as well as by access control. */
export function buildWhere(f: Filters) {
  const and: Record<string, unknown>[] = [{ published: { equals: true } }]
  if (f.process.length) and.push({ process: { in: f.process } })
  if (f.status.length) and.push({ status: { in: f.status } })
  if (f.minScore !== undefined) and.push({ score: { greater_than_equal: f.minScore } })
  if (f.sampleOnly) and.push({ sampleAvailable: { equals: true } })
  if (f.tokuma) and.push({ isTokuma: { equals: true } })
  return { and }
}

export const sortKey = (f: Filters) => (f.sort === 'score' ? '-score' : f.sort === 'bags' ? '-bags' : 'name')

/** One rule for every place a price could appear: Tokuma lots are priced by the producer, never by Addis Exporter. */
export function priceLine(lot: Pick<PublicLot, 'isTokuma' | 'pricing'>, onRequest: string): string {
  return lot.isTokuma || lot.pricing === 'set-by-producer' ? PRODUCER_SET_PRICE : onRequest
}

export const COMPARE_MAX = 3
export function parseCompare(raw: string | string[] | undefined): string[] {
  const ids = csv(raw).map((s) => s.trim())
  return [...new Set(ids)].filter((s) => /^[A-Za-z0-9-]{3,40}$/.test(s)).slice(0, COMPARE_MAX)
}
