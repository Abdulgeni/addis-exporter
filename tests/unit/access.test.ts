import { describe, expect, it } from 'vitest'
import { eudrRead, idOf, isAdmin, lotRead, nobody, ownOrAdmin, producerRead, publishedOrAdmin } from '@/access'

type Fn = (...a: unknown[]) => unknown
const as = (user: unknown) => ({ req: { user } })
const admin = { id: 1, role: 'admin' }
const buyer = { id: 7, role: 'buyer' }
const producer = { id: 9, role: 'producer', producer: 42 }

describe('access helpers', () => {
  it('isAdmin and nobody', () => {
    expect((isAdmin as Fn)(as(admin))).toBe(true)
    expect((isAdmin as Fn)(as(buyer))).toBe(false)
    expect((isAdmin as Fn)(as(null))).toBe(false)
    expect((nobody as Fn)(as(admin))).toBe(false)
  })
  it('ownOrAdmin lets admins see all, buyers only theirs, anonymous nothing', () => {
    const rule = ownOrAdmin('buyer') as Fn
    expect(rule(as(admin))).toBe(true)
    expect(rule(as(buyer))).toEqual({ buyer: { equals: 7 } })
    expect(rule(as(null))).toBe(false)
  })
  it('publishedOrAdmin hides drafts from the public', () => {
    expect((publishedOrAdmin as Fn)(as(admin))).toBe(true)
    expect((publishedOrAdmin as Fn)(as(null))).toEqual({ published: { equals: true } })
  })
  it('lots: public sees published, producers also their own, admins all', () => {
    expect((lotRead as Fn)(as(admin))).toBe(true)
    expect((lotRead as Fn)(as(null))).toEqual({ published: { equals: true } })
    expect((lotRead as Fn)(as(buyer))).toEqual({ published: { equals: true } })
    expect((lotRead as Fn)(as(producer))).toEqual({
      or: [{ published: { equals: true } }, { producer: { equals: 42 } }],
    })
  })
  it('producers: names are public only with consent on file and show-name on', () => {
    const consented = { and: [{ showName: { equals: true } }, { consentOnFile: { equals: true } }] }
    expect((producerRead as Fn)(as(admin))).toBe(true)
    expect((producerRead as Fn)(as(null))).toEqual(consented)
    expect((producerRead as Fn)(as(buyer))).toEqual(consented)
    expect((producerRead as Fn)(as(producer))).toEqual({ or: [consented, { id: { equals: 42 } }] })
  })
  it('EUDR polygons: admins and approved buyers only', () => {
    expect((eudrRead as Fn)(as(admin))).toBe(true)
    expect((eudrRead as Fn)(as({ ...buyer, approvedBuyer: true }))).toBe(true)
    expect((eudrRead as Fn)(as({ ...buyer, approvedBuyer: false }))).toBe(false)
    expect((eudrRead as Fn)(as(producer))).toBe(false)
    expect((eudrRead as Fn)(as(null))).toBe(false)
  })
  it('idOf reads an id or a populated document', () => {
    expect(idOf(5)).toBe(5)
    expect(idOf({ id: 8 })).toBe(8)
    expect(idOf(null)).toBeNull()
  })
})
