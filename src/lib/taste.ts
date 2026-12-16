import { FLAVOUR_AXES } from './constants'

export type Axis = (typeof FLAVOUR_AXES)[number]
export type TasteLot = {
  lotId: string
  name: string
  process: string
  score: number | null
  notes: string[]
  status: string
  illustrative: boolean
  flavour: Record<Axis, number | null>
}
export type Fit<T extends TasteLot = TasteLot> = { lot: T; fit: number }

export const isAxis = (v: string): v is Axis => (FLAVOUR_AXES as readonly string[]).includes(v)

/**
 * Fit = the average of the lot's own flavour scores (0 to 10) on the axes the visitor picked, shown as a percentage.
 * Lots that are sold, or that have no flavour scores at all, are left out. Ties go to the higher cupping score, then
 * the lot id, so the order is stable. Nothing here is a claim about taste beyond the numbers the lot already carries.
 */
export function matchLots<T extends TasteLot>(picked: Axis[], lots: T[], limit = 3): Fit<T>[] {
  const axes = [...new Set(picked)]
  if (axes.length === 0) return []
  return lots
    .filter((l) => l.status !== 'sold' && FLAVOUR_AXES.some((a) => l.flavour[a] != null))
    .map((lot) => {
      const sum = axes.reduce((n, a) => n + (lot.flavour[a] ?? 0), 0)
      return { lot, fit: Math.round((sum / axes.length) * 10) }
    })
    .sort((a, b) => b.fit - a.fit || (b.lot.score ?? 0) - (a.lot.score ?? 0) || a.lot.lotId.localeCompare(b.lot.lotId))
    .slice(0, limit)
}
