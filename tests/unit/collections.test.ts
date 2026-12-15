import { describe, expect, it } from 'vitest'
import { AuditLog } from '@/collections/AuditLog'
import { Contracts } from '@/collections/Contracts'
import { Lots } from '@/collections/Lots'
import { Posts } from '@/collections/Posts'
import { Producers } from '@/collections/Producers'
import { QuoteRequests } from '@/collections/QuoteRequests'
import { Readings } from '@/collections/Readings'
import { SampleRequests } from '@/collections/SampleRequests'
import { Shipments } from '@/collections/Shipments'
import { Sites } from '@/collections/Sites'
import { Subscribers } from '@/collections/Subscribers'
import { VisitRequests } from '@/collections/VisitRequests'
import { SiteSettings } from '@/globals/SiteSettings'
import { SAMPLE_CAP } from '@/lib/constants'

type Fn = (...a: unknown[]) => unknown
type Col = {
  access?: Record<string, Fn>
  fields: { name?: string; [k: string]: unknown }[]
  hooks?: Record<string, Fn[]>
}
const as = (user: unknown) => ({ req: { user } })
const admin = { id: 1, role: 'admin' }
const buyer = { id: 7, role: 'buyer' }
const field = (c: unknown, name: string) => (c as Col).fields.find((f) => f.name === name) as Record<string, unknown>
const acc = (c: unknown) => (c as Col).access as Record<string, Fn>

describe('private data is never public', () => {
  it.each([
    ['sample-requests', SampleRequests],
    ['visit-requests', VisitRequests],
    ['quote-requests', QuoteRequests],
    ['contracts', Contracts],
    ['shipments', Shipments],
    ['readings', Readings],
  ])('%s: anonymous cannot read', (_n, c) => {
    expect(acc(c).read(as(null))).toBe(false)
  })
  it('buyers are limited to their own rows', () => {
    expect(acc(SampleRequests).read(as(buyer))).toEqual({ requester: { equals: 7 } })
    expect(acc(VisitRequests).read(as(buyer))).toEqual({ requester: { equals: 7 } })
    expect(acc(QuoteRequests).read(as(buyer))).toEqual({ requester: { equals: 7 } })
    expect(acc(Contracts).read(as(buyer))).toEqual({ buyer: { equals: 7 } })
  })
  it('shipments and readings follow the buyer on the contract', () => {
    expect(acc(Shipments).read(as(buyer))).toEqual({ 'contract.buyer': { equals: 7 } })
    expect(acc(Readings).read(as(buyer))).toEqual({ 'shipment.contract.buyer': { equals: 7 } })
    expect(acc(Shipments).read(as(admin))).toBe(true)
  })
  it('only admins write contracts, shipments, readings, lots and sites', () => {
    for (const c of [Contracts, Shipments, Readings, Lots, Sites, Producers, Posts]) {
      expect(acc(c).create(as(buyer))).toBe(false)
      expect(acc(c).update(as(buyer))).toBe(false)
      expect(acc(c).delete(as(buyer))).toBe(false)
      expect(acc(c).create(as(admin))).toBe(true)
    }
  })
  it('subscribers are admin only', () => {
    expect(acc(Subscribers).read(as(null))).toBe(false)
    expect(acc(Subscribers).read(as(buyer))).toBe(false)
    expect(acc(Subscribers).read(as(admin))).toBe(true)
  })
  it('requests: any signed-in user can file one, only admins change it', () => {
    for (const c of [SampleRequests, VisitRequests, QuoteRequests]) {
      expect(acc(c).create(as(buyer))).toBe(true)
      expect(acc(c).create(as(null))).toBe(false)
      expect(acc(c).update(as(buyer))).toBe(false)
    }
  })
  it('request status can be set by admins only', () => {
    for (const c of [SampleRequests, VisitRequests, QuoteRequests]) {
      const f = field(c, 'status') as { access: Record<string, Fn> }
      expect(f.access.update(as(buyer))).toBe(false)
      expect(f.access.update(as(admin))).toBe(true)
    }
  })
  it('the ICS token is hidden and readable by admins only', () => {
    const f = field(VisitRequests, 'icsToken') as { access: Record<string, Fn> }
    expect(f.access.read(as(buyer))).toBe(false)
  })
})

describe('audit log', () => {
  it('is append-only: nobody can create, edit or delete through the API', () => {
    for (const op of ['create', 'update', 'delete']) expect(acc(AuditLog)[op](as(admin))).toBe(false)
    expect(acc(AuditLog).read(as(admin))).toBe(true)
    expect(acc(AuditLog).read(as(buyer))).toBe(false)
  })
  it('lot, site, post, producer and contract edits are recorded', () => {
    for (const c of [Lots, Sites, Posts, Producers, Contracts]) {
      expect((c as Col).hooks?.afterChange?.length).toBeGreaterThan(0)
    }
  })
})

describe('Producers consent rule', () => {
  const validateHook = (Producers as Col).hooks?.beforeValidate?.[0] as Fn
  it('switches the name off when no consent is on file', () => {
    expect(validateHook({ data: { name: 'A', showName: true, consentOnFile: false } })).toMatchObject({
      showName: false,
    })
  })
  it('keeps the name on when consent is on file', () => {
    expect(validateHook({ data: { name: 'A', showName: true, consentOnFile: true } })).toMatchObject({ showName: true })
  })
  it('only admins can tick consent', () => {
    const f = field(Producers, 'consentOnFile') as { access: Record<string, Fn> }
    expect(f.access.update(as(buyer))).toBe(false)
    expect(f.access.update(as(admin))).toBe(true)
  })
})

describe('Lots rules', () => {
  // [0] is the producer edit guard, which must see the caller's raw input first; the Tokuma rule is [1].
  const validateHook = (Lots as Col).hooks?.beforeValidate?.[1] as Fn
  it('Tokuma lots always have the producer as exporter of record and producer-set pricing', () => {
    expect(
      validateHook({ data: { isTokuma: true, exporterOfRecord: 'addis-exporter', pricing: 'on-request' } }),
    ).toMatchObject({
      exporterOfRecord: 'producer',
      pricing: 'set-by-producer',
    })
  })
  it('other lots keep what the editor chose', () => {
    expect(validateHook({ data: { isTokuma: false, exporterOfRecord: 'to-verify' } })).toMatchObject({
      exporterOfRecord: 'to-verify',
    })
  })
  it('a lot can be published only after sign-off is approved', () => {
    const v = field(Lots, 'published').validate as Fn
    expect(v(true, { siblingData: { signOffStatus: 'pending' } })).toMatch(/sign-off/)
    expect(v(true, { siblingData: { signOffStatus: 'approved' } })).toBe(true)
    expect(v(false, { siblingData: { signOffStatus: 'draft' } })).toBe(true)
  })
  it('EUDR polygons are hidden from the public', () => {
    const f = field(Lots, 'eudrPolygon') as { access: { read: Fn } }
    expect(f.access.read(as(null))).toBe(false)
    expect(f.access.read(as({ role: 'buyer', approvedBuyer: true }))).toBe(true)
  })
  it('lots start as illustrative', () => {
    expect(field(Lots, 'illustrative').defaultValue).toBe(true)
  })
})

describe('other rules', () => {
  it('a post with legal review pending cannot be published', () => {
    const v = field(Posts, 'published').validate as Fn
    expect(v(true, { siblingData: { legalReview: 'pending' } })).toMatch(/Legal review/)
    expect(v(true, { siblingData: { legalReview: 'cleared' } })).toBe(true)
    expect(v(true, { siblingData: { legalReview: 'not-needed' } })).toBe(true)
  })
  it('map pins stay at zone level (2 decimals)', () => {
    const zone = field(Sites, 'zone') as { fields: { name: string; validate: Fn }[] }
    const lat = zone.fields.find((f) => f.name === 'lat')?.validate as Fn
    expect(lat(8.12)).toBe(true)
    expect(lat(null)).toBe(true)
    expect(lat(8.123456)).toMatch(/2 decimals/)
  })
  it('a sample box holds 1 to 5 items', () => {
    const items = field(SampleRequests, 'items') as { minRows: number; maxRows: number }
    expect(items.minRows).toBe(1)
    expect(items.maxRows).toBe(SAMPLE_CAP)
    expect(SAMPLE_CAP).toBe(5)
  })
  it('visit end date cannot be before the start date', () => {
    const v = field(VisitRequests, 'to').validate as Fn
    expect(v('2026-03-01', { siblingData: { from: '2026-03-05' } })).toMatch(/before/)
    expect(v('2026-03-05', { siblingData: { from: '2026-03-05' } })).toBe(true)
  })
  it('a visit request gets a long random ICS token on create only', async () => {
    const fns = (VisitRequests as Col).hooks?.beforeChange as Fn[]
    const make = (op: string) =>
      fns.reduce<unknown>((d, f) => f({ data: d, operation: op, req: { user: { id: 3, role: 'buyer' } } }), {})
    const a = fns.reduce<unknown>(
      (d, f) => f({ data: d, operation: 'create', req: { user: { id: 3, role: 'buyer' } } }),
      { icsToken: 'attacker-chosen' },
    ) as { icsToken: string; requester: number }
    expect(a.icsToken).toMatch(/^[0-9a-f]{48}$/)
    expect(a.requester).toBe(3)
    expect((make('update') as { icsToken?: string }).icsToken).toBeUndefined()
  })
  it('settings default to the confirmed contact email and no phone numbers', () => {
    const email = field(SiteSettings, 'contactEmail')
    expect(email.defaultValue).toBe('coffee@addisexporter.com')
    expect(field(SiteSettings, 'phones').type).toBe('array')
  })
})
