import { describe, expect, it } from 'vitest'
import { addToBox, type BoxItem, parseBox, removeFromBox } from '../../src/lib/sample-box'

const item = (n: number): BoxItem => ({ lotId: `LOT-${n}-X`, name: `Lot ${n}`, process: 'Natural' })

describe('sample box', () => {
  it('holds at most five samples', () => {
    let box: BoxItem[] = []
    for (let i = 1; i <= 5; i++) box = addToBox(box, item(i)).box
    const sixth = addToBox(box, item(6))
    expect(sixth.ok).toBe(false)
    expect(sixth.reason).toBe('full')
    expect(sixth.box).toHaveLength(5)
  })
  it('does not add the same lot twice', () => {
    const once = addToBox([], item(1)).box
    expect(addToBox(once, item(1)).reason).toBe('duplicate')
  })
  it('removes a lot and frees a place', () => {
    const box = [item(1), item(2)]
    expect(removeFromBox(box, 'LOT-1-X').map((b) => b.lotId)).toEqual(['LOT-2-X'])
  })
  it('reads stored data defensively', () => {
    expect(parseBox(null)).toEqual([])
    expect(parseBox('not json')).toEqual([])
    expect(parseBox('{"a":1}')).toEqual([])
    const stored = JSON.stringify([item(1), item(1), { lotId: '<img onerror=x>' }, ...[2, 3, 4, 5, 6, 7].map(item)])
    const box = parseBox(stored)
    expect(box).toHaveLength(5)
    expect(new Set(box.map((b) => b.lotId)).size).toBe(5)
    expect(box.every((b) => /^[A-Za-z0-9-]+$/.test(b.lotId))).toBe(true)
  })
})
