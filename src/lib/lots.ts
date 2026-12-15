import config from '@payload-config'
import { getPayload } from 'payload'
import type { Locale } from '@/i18n/routing'
import { buildWhere, type Filters, type PublicLot, sortKey } from './offer'
import { type RawLot, toPublicLot } from './public-lot'

/**
 * Reads go through Payload access control (overrideAccess: false), so an unpublished lot or a producer without
 * consent can never reach a page. A database failure gives an empty result, so pages show their empty state.
 */
export async function getLots(locale: Locale, filters: Filters): Promise<{ lots: PublicLot[]; ok: boolean }> {
  try {
    const payload = await getPayload({ config })
    const res = await payload.find({
      collection: 'lots',
      locale,
      fallbackLocale: 'en',
      // biome-ignore lint/suspicious/noExplicitAny: Payload's Where type is generated; the object is built and tested in offer.ts
      where: buildWhere(filters) as any,
      sort: sortKey(filters),
      limit: 100,
      depth: 2,
      overrideAccess: false,
    })
    return { lots: (res.docs as unknown as RawLot[]).map(toPublicLot), ok: true }
  } catch {
    return { lots: [], ok: false }
  }
}

export async function getLotsByLotIds(locale: Locale, lotIds: string[]): Promise<PublicLot[]> {
  if (!lotIds.length) return []
  try {
    const payload = await getPayload({ config })
    const res = await payload.find({
      collection: 'lots',
      locale,
      fallbackLocale: 'en',
      where: { and: [{ published: { equals: true } }, { lotId: { in: lotIds } }] },
      limit: lotIds.length,
      depth: 2,
      overrideAccess: false,
    })
    const byId = new Map((res.docs as unknown as RawLot[]).map((d) => [d.lotId, toPublicLot(d)]))
    return lotIds.map((id) => byId.get(id)).filter((l): l is PublicLot => Boolean(l))
  } catch {
    return []
  }
}

export async function getLot(locale: Locale, lotId: string): Promise<PublicLot | null> {
  return (await getLotsByLotIds(locale, [lotId]))[0] ?? null
}
