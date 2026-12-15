import { SAMPLE_CAP } from './constants'

export type LotForSample = {
  id: number | string
  lotId: string
  published?: boolean | null
  sampleAvailable?: boolean | null
  status?: string | null
}
export type SampleItem = { lot: number | string | { id: number | string } | null; quantity?: number | null }

const lotKey = (l: SampleItem['lot']) => (l && typeof l === 'object' ? l.id : l)

/** Returns an error message, or null when the box is allowed. Pure so it can be unit-tested. */
export function checkSampleBox(items: SampleItem[] | undefined, lots: Map<string, LotForSample>): string | null {
  if (!items?.length) return 'Add at least one sample.'
  const ids = items.map((i) => String(lotKey(i.lot)))
  const total = items.reduce((n, i) => n + Math.max(1, i.quantity ?? 1), 0)
  if (total > SAMPLE_CAP) return `A sample box holds at most ${SAMPLE_CAP} samples.`
  if (new Set(ids).size !== ids.length) return 'Each lot can appear once in a sample box.'
  for (const id of ids) {
    const lot = lots.get(id)
    if (!lot?.published) return `Lot ${id} is not available.`
    if (!lot.sampleAvailable || lot.status === 'sold') return `Lot ${lot.lotId} has no sample available.`
  }
  return null
}
