import { describe, expect, it } from 'vitest'
import { type Axis, isAxis, matchLots, type TasteLot } from '../../src/lib/taste'

const lot = (lotId: string, over: Partial<TasteLot> = {}, flavour: Partial<Record<Axis, number>> = {}): TasteLot => ({
  lotId,
  name: lotId,
  process: 'Washed',
  score: 86,
  notes: [],
  status: 'available',
  illustrative: true,
  flavour: { acidity: 5, sweetness: 5, body: 5, florals: 5, fruit: 5, finish: 5, ...flavour },
  ...over,
})

describe('matchLots', () => {
  it('ranks lots by their average on the picked flavours', () => {
    const lots = [
      lot('A', {}, { florals: 9, fruit: 3 }),
      lot('B', {}, { florals: 4, fruit: 8 }),
      lot('C', {}, { florals: 7, fruit: 7 }),
    ]
    expect(matchLots(['florals'], lots).map((m) => m.lot.lotId)).toEqual(['A', 'C', 'B'])
    expect(matchLots(['florals', 'fruit'], lots).map((m) => m.lot.lotId)).toEqual(['C', 'A', 'B'])
    expect(matchLots(['florals', 'fruit'], lots)[0].fit).toBe(70)
  })
  it('returns nothing when nothing is picked', () => {
    expect(matchLots([], [lot('A')])).toEqual([])
  })
  it('ignores repeated picks', () => {
    expect(matchLots(['body', 'body'], [lot('A', {}, { body: 8 })])[0].fit).toBe(80)
  })
  it('leaves out sold lots and lots with no flavour scores', () => {
    const none = lot('N')
    none.flavour = { acidity: null, sweetness: null, body: null, florals: null, fruit: null, finish: null }
    const ids = matchLots(['body'], [lot('S', { status: 'sold' }), none, lot('OK')]).map((m) => m.lot.lotId)
    expect(ids).toEqual(['OK'])
  })
  it('breaks ties by cupping score, then lot id, and respects the limit', () => {
    const lots = [lot('B', { score: 85 }), lot('A', { score: 85 }), lot('C', { score: 88 }), lot('D', { score: 80 })]
    expect(matchLots(['body'], lots).map((m) => m.lot.lotId)).toEqual(['C', 'A', 'B'])
    expect(matchLots(['body'], lots, 1)).toHaveLength(1)
  })
  it('knows which strings are flavour axes', () => {
    expect(isAxis('florals')).toBe(true)
    expect(isAxis('bitter')).toBe(false)
  })
})
