import { describe, expect, it } from 'vitest'
import { shallowDiff } from '@/hooks/audit'
import { checkSampleBox, type LotForSample } from '@/lib/sample-rules'

const lot = (id: string, over: Partial<LotForSample> = {}): [string, LotForSample] => [
  id,
  { id, lotId: `L-${id}`, published: true, sampleAvailable: true, status: 'available', ...over },
]
const lots = new Map([
  lot('1'),
  lot('2'),
  lot('3'),
  lot('4'),
  lot('5'),
  lot('6'),
  lot('9', { sampleAvailable: false }),
  lot('8', { status: 'sold' }),
  lot('7', { published: false }),
])
const items = (...ids: (string | number)[]) => ids.map((id) => ({ lot: id }))

describe('checkSampleBox', () => {
  it('accepts 1 to 5 distinct available lots', () => {
    expect(checkSampleBox(items('1'), lots)).toBeNull()
    expect(checkSampleBox(items('1', '2', '3', '4', '5'), lots)).toBeNull()
  })
  it('rejects an empty box', () => expect(checkSampleBox([], lots)).toMatch(/at least one/))
  it('rejects a sixth sample, including by quantity', () => {
    expect(checkSampleBox(items('1', '2', '3', '4', '5', '6'), lots)).toMatch(/at most 5/)
    expect(checkSampleBox([{ lot: '1', quantity: 6 }], lots)).toMatch(/at most 5/)
  })
  it('rejects the same lot twice', () => expect(checkSampleBox(items('1', '1'), lots)).toMatch(/once/))
  it('rejects lots that are unknown, unpublished, without sample or sold', () => {
    expect(checkSampleBox(items('99'), lots)).toMatch(/not available/)
    expect(checkSampleBox(items('7'), lots)).toMatch(/not available/)
    expect(checkSampleBox(items('9'), lots)).toMatch(/no sample/)
    expect(checkSampleBox(items('8'), lots)).toMatch(/no sample/)
  })
  it('reads populated lot documents', () => {
    expect(checkSampleBox([{ lot: { id: '2' } }], lots)).toBeNull()
  })
})

describe('shallowDiff', () => {
  it('lists only changed fields and ignores timestamps', () => {
    const d = shallowDiff({ a: 1, b: { x: 1 }, updatedAt: 'x' }, { a: 2, b: { x: 1 }, updatedAt: 'y' })
    expect(d).toEqual({ a: { from: 1, to: 2 } })
  })
  it('catches nested edits and added or removed fields', () => {
    expect(shallowDiff({ b: { x: 1 } }, { b: { x: 2 } })).toEqual({ b: { from: { x: 1 }, to: { x: 2 } } })
    expect(shallowDiff({ a: 1 }, { a: 1, c: 3 })).toEqual({ c: { from: null, to: 3 } })
    expect(shallowDiff({ a: 1 }, { a: 1 })).toEqual({})
  })
  it('does not call a filled-in relationship a change: an id and the same record are the same producer', () => {
    const producer = { id: 1, name: 'Abrar', createdAt: 'x', updatedAt: 'y' }
    expect(shallowDiff({ producer: 1 }, { producer: producer })).toEqual({})
    expect(
      shallowDiff(
        { lots: [1, 2] },
        {
          lots: [
            { ...producer, id: 1 },
            { ...producer, id: 2 },
          ],
        },
      ),
    ).toEqual({})
    expect(shallowDiff({ producer: 1 }, { producer: { ...producer, id: 2 } })).toEqual({
      producer: { from: 1, to: 2 },
    })
  })
  it('does not call a missing value a change from null, but still sees a value appear', () => {
    expect(shallowDiff({ a: null }, {})).toEqual({})
    expect(shallowDiff({}, { a: null })).toEqual({})
    expect(shallowDiff({}, { a: 0 })).toEqual({ a: { from: null, to: 0 } })
  })
  it('still catches an edit inside an array row, even though each row has its own id', () => {
    const before = { notes: [{ id: 'r1', note: 'cocoa' }] }
    const after = { notes: [{ id: 'r1', note: 'jasmine' }] }
    expect(Object.keys(shallowDiff(before, after))).toEqual(['notes'])
  })
})
