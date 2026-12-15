import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

const TEST_URL = process.env.TEST_DATABASE_URL
const d = TEST_URL ? describe : describe.skip

type U = { id: number; role: 'admin' | 'buyer' | 'producer'; [k: string]: unknown }
let payload: Payload
let admin: U
let buyerA: U
let buyerB: U
let approved: U
let producerUser: U
let producerId: number
const as = (user: U) => ({ user: { ...user, collection: 'users' } as never, overrideAccess: false })

async function user(email: string, extra: Record<string, unknown> = {}) {
  const doc = await payload.create({
    collection: 'users',
    data: { email, password: 'Test-pass-12345', ...extra } as never,
    overrideAccess: true,
  })
  return doc as unknown as U
}
const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id: unknown }).id : v)
const count = async (collection: string) =>
  (await payload.count({ collection: collection as never, overrideAccess: true })).totalDocs

d('content model on a real Postgres', () => {
  beforeAll(async () => {
    // This suite drops every table first, so it refuses any database that is not clearly a test database.
    if (!/test/i.test(new globalThis.URL(TEST_URL as string).pathname)) {
      throw new Error('TEST_DATABASE_URL must point at a database whose name contains "test". It will be wiped.')
    }
    process.env.DATABASE_URL = TEST_URL
    process.env.PAYLOAD_SECRET = 'integration-test-secret'
    const { getPayload } = await import('payload')
    const config = (await import('../../src/payload.config')).default
    payload = await getPayload({ config })
    await payload.db.drizzle.execute('drop schema public cascade; create schema public;' as never)
    await payload.db.migrate()
    const { seed } = await import('../../src/seed')
    await seed(payload)
    admin = await user('admin@test.dev') // the very first account becomes the admin
    buyerA = await user('a@test.dev', { role: 'buyer' })
    buyerB = await user('b@test.dev', { role: 'buyer' })
    approved = await user('approved@test.dev', { role: 'buyer', approvedBuyer: true })
    const p = await payload.find({
      collection: 'producers',
      where: { name: { equals: 'Abrar Keno' } },
      overrideAccess: true,
    })
    producerId = p.docs[0].id as number
    producerUser = await user('prod@test.dev', { role: 'producer', producer: producerId })
  })
  afterAll(async () => {
    await payload?.destroy()
  })

  it('the first account is the admin, later ones keep their role', () => {
    expect(admin.role).toBe('admin')
    expect(buyerA.role).toBe('buyer')
  })

  it('seed: 4 lots, 6 sites, 1 post, and re-running adds nothing (no new audit rows either)', async () => {
    expect([await count('lots'), await count('sites'), await count('posts'), await count('media')]).toEqual([
      4, 6, 1, 6,
    ])
    const audit = await count('audit-log')
    const { seed } = await import('../../src/seed')
    await seed(payload)
    expect([await count('lots'), await count('sites'), await count('posts'), await count('media')]).toEqual([
      4, 6, 1, 6,
    ])
    expect(await count('audit-log')).toBe(audit)
  })

  it('Tokuma lots always have the producer as exporter of record and producer-set pricing', async () => {
    const l = await payload.find({ collection: 'lots', where: { isTokuma: { equals: true } }, overrideAccess: true })
    expect(l.totalDocs).toBe(2)
    for (const lot of l.docs) {
      expect(lot.exporterOfRecord).toBe('producer')
      expect(lot.pricing).toBe('set-by-producer')
      expect(lot.illustrative).toBe(true)
    }
  })

  it('the public sees published lots only, and cannot publish without sign-off', async () => {
    await payload.create({
      collection: 'lots',
      data: { lotId: 'DRAFT-1', name: 'Draft', process: 'Washed' },
      overrideAccess: true,
    } as never)
    const anon = await payload.find({ collection: 'lots', overrideAccess: false, limit: 50 })
    expect(anon.docs.map((x) => x.lotId).sort()).toEqual(['ATM-G1-W-01', 'TKM-AK-N-01', 'TKM-NAN-W-01', 'TLL-N-01'])
    await expect(
      payload.create({
        collection: 'lots',
        data: { lotId: 'BAD-1', name: 'Bad', process: 'Washed', signOffStatus: 'pending', published: true },
        overrideAccess: true,
      } as never),
    ).rejects.toThrow()
  })

  it('producer names stay hidden until consent is on file and the producer is shown', async () => {
    const anon = await payload.find({ collection: 'producers', overrideAccess: false })
    expect(anon.totalDocs).toBe(0)
    const lot = await payload.find({
      collection: 'lots',
      where: { lotId: { equals: 'TKM-AK-N-01' } },
      depth: 1,
      overrideAccess: false,
    })
    expect(JSON.stringify(lot.docs[0])).not.toContain('Abrar')
    // showName without consent is switched off on save
    const blocked = await payload.update({
      collection: 'producers',
      id: producerId,
      data: { showName: true },
      overrideAccess: true,
    })
    expect(blocked.showName).toBe(false)
    await payload.update({
      collection: 'producers',
      id: producerId,
      data: { consentOnFile: true, showName: true },
      overrideAccess: true,
    })
    const shown = await payload.find({ collection: 'producers', overrideAccess: false })
    expect(shown.docs.map((x) => x.name)).toEqual(['Abrar Keno'])
    await payload.update({
      collection: 'producers',
      id: producerId,
      data: { showName: false, consentOnFile: false },
      overrideAccess: true,
    })
  })

  it('EUDR polygons are visible to admins and approved buyers only', async () => {
    const poly = {
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [0, 1],
          [1, 1],
          [0, 0],
        ],
      ],
    }
    const lot = await payload.create({
      collection: 'lots',
      data: {
        lotId: 'EUDR-1',
        name: 'EUDR',
        process: 'Natural',
        eudrPolygon: poly,
        signOffStatus: 'approved',
        published: true,
      },
      overrideAccess: true,
    } as never)
    const read = async (u?: U) =>
      (await payload.findByID({ collection: 'lots', id: lot.id, ...(u ? as(u) : { overrideAccess: false }) })) as {
        eudrPolygon?: unknown
      }
    expect((await read()).eudrPolygon).toBeUndefined()
    expect((await read(buyerA)).eudrPolygon).toBeUndefined()
    expect((await read(approved)).eudrPolygon).toEqual(poly)
    expect((await read(admin)).eudrPolygon).toEqual(poly)
  })

  it('producers see their own unpublished lots and no one else’s', async () => {
    const own = await payload.create({
      collection: 'lots',
      data: { lotId: 'OWN-1', name: 'Own', process: 'Washed', producer: producerId },
      overrideAccess: true,
    } as never)
    const res = await payload.find({ collection: 'lots', ...as(producerUser), limit: 50 })
    const ids = res.docs.map((x) => x.lotId)
    expect(ids).toContain('OWN-1')
    expect(ids).not.toContain('DRAFT-1')
    await payload.delete({ collection: 'lots', id: own.id, overrideAccess: true })
  })

  it('sample requests: own data only, 5-sample cap, only available lots', async () => {
    const lots = (
      await payload.find({ collection: 'lots', where: { sampleAvailable: { equals: true } }, overrideAccess: true })
    ).docs
    expect(lots.length).toBe(3)
    const base = { name: 'A', email: 'a@test.dev', country: 'DE' }
    const ok = await payload.create({
      collection: 'sample-requests',
      data: { ...base, items: [{ lot: lots[0].id }, { lot: lots[1].id }] } as never,
      ...as(buyerA),
    })
    expect(idOf((ok as { requester: unknown }).requester)).toBe(buyerA.id)
    const noSample = (
      await payload.find({ collection: 'lots', where: { lotId: { equals: 'TLL-N-01' } }, overrideAccess: true })
    ).docs[0]
    await expect(
      payload.create({
        collection: 'sample-requests',
        data: { ...base, items: [{ lot: noSample.id }] } as never,
        ...as(buyerA),
      }),
    ).rejects.toThrow(/sample/i)
    await expect(
      payload.create({
        collection: 'sample-requests',
        data: { ...base, items: [{ lot: lots[0].id }, { lot: lots[0].id }] } as never,
        ...as(buyerA),
      }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'sample-requests',
        data: { ...base, items: Array.from({ length: 6 }, () => ({ lot: lots[0].id })) } as never,
        ...as(buyerA),
      }),
    ).rejects.toThrow()
    const mine = await payload.find({ collection: 'sample-requests', ...as(buyerA) })
    const theirs = await payload.find({ collection: 'sample-requests', ...as(buyerB) })
    const all = await payload.find({ collection: 'sample-requests', ...as(admin) })
    expect([mine.totalDocs, theirs.totalDocs, all.totalDocs]).toEqual([1, 0, 1])
    // a buyer cannot change their own request status
    await expect(
      payload.update({ collection: 'sample-requests', id: ok.id, data: { status: 'approved' }, ...as(buyerA) }),
    ).rejects.toThrow()
  })

  it('visit requests: token is generated, hidden from the requester, and the request is private', async () => {
    const v = await payload.create({
      collection: 'visit-requests',
      data: {
        session: 'Washing station tour',
        from: '2026-03-01',
        to: '2026-03-03',
        groupSize: 4,
        name: 'A',
        email: 'a@test.dev',
      } as never,
      ...as(buyerA),
    })
    const asBuyer = (await payload.findByID({ collection: 'visit-requests', id: v.id, ...as(buyerA) })) as {
      icsToken?: string
      status: string
    }
    expect(asBuyer.icsToken).toBeUndefined()
    expect(asBuyer.status).toBe('pending')
    const asAdmin = (await payload.findByID({ collection: 'visit-requests', id: v.id, ...as(admin) })) as {
      icsToken?: string
    }
    expect(asAdmin.icsToken).toMatch(/^[0-9a-f]{48}$/)
    expect((await payload.find({ collection: 'visit-requests', ...as(buyerB) })).totalDocs).toBe(0)
    await expect(
      payload.create({
        collection: 'visit-requests',
        data: {
          session: 'x',
          from: '2026-03-05',
          to: '2026-03-01',
          groupSize: 1,
          name: 'A',
          email: 'a@test.dev',
        } as never,
        ...as(buyerA),
      }),
    ).rejects.toThrow()
  })

  it('shipments and readings follow the buyer on the contract', async () => {
    const lot = (await payload.find({ collection: 'lots', limit: 1, overrideAccess: true })).docs[0]
    const contract = await payload.create({
      collection: 'contracts',
      data: { reference: 'C-1', buyer: buyerA.id, lots: [lot.id], status: 'active' },
      overrideAccess: true,
    })
    const ship = await payload.create({
      collection: 'shipments',
      data: { deviceId: 'DEV-1', route: 'Djibouti to Hamburg', contract: contract.id },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'readings',
      data: { shipment: ship.id, at: '2026-03-01T00:00:00.000Z', temperatureC: 21.5, humidityRH: 55 },
      overrideAccess: true,
    })
    expect((await payload.find({ collection: 'contracts', ...as(buyerA) })).totalDocs).toBe(1)
    expect((await payload.find({ collection: 'contracts', ...as(buyerB) })).totalDocs).toBe(0)
    expect((await payload.find({ collection: 'shipments', ...as(buyerA) })).totalDocs).toBe(1)
    expect((await payload.find({ collection: 'shipments', ...as(buyerB) })).totalDocs).toBe(0)
    expect((await payload.find({ collection: 'readings', ...as(buyerA) })).totalDocs).toBe(1)
    expect((await payload.find({ collection: 'readings', ...as(buyerB) })).totalDocs).toBe(0)
    await expect(payload.find({ collection: 'readings', overrideAccess: false })).rejects.toThrow(/not allowed/)
  })

  it('quote requests are private and quote files are never public', async () => {
    const q = await payload.create({
      collection: 'quote-requests',
      data: { type: 'bag', email: 'a@test.dev', spec: '500 jute bags' } as never,
      ...as(buyerA),
    })
    expect((await payload.find({ collection: 'quote-requests', ...as(buyerB) })).totalDocs).toBe(0)
    expect((await payload.findByID({ collection: 'quote-requests', id: q.id, ...as(buyerA) })).id).toBe(q.id)
    await expect(payload.find({ collection: 'quote-files', overrideAccess: false })).rejects.toThrow(/not allowed/)
  })

  it('posts: drafts are hidden; a post with legal review pending cannot be published', async () => {
    await payload.create({ collection: 'posts', data: { slug: 'draft', title: 'Draft' }, overrideAccess: true })
    const anon = await payload.find({ collection: 'posts', overrideAccess: false })
    expect(anon.docs.map((p) => p.slug)).toEqual(['journal-opens-soon'])
    await expect(
      payload.create({
        collection: 'posts',
        data: { slug: 'ppwr', title: 'PPWR', legalReview: 'pending', published: true },
        overrideAccess: true,
      }),
    ).rejects.toThrow()
  })

  it('audit log records lot edits with a diff, and cannot be edited through the API', async () => {
    const lot = (
      await payload.find({ collection: 'lots', where: { lotId: { equals: 'TLL-N-01' } }, overrideAccess: true })
    ).docs[0]
    await payload.update({
      collection: 'lots',
      id: lot.id,
      data: { score: 85.5 },
      req: { user: { ...admin, collection: 'users' } } as never,
      overrideAccess: true,
    })
    const log = await payload.find({
      collection: 'audit-log',
      where: {
        and: [
          { collection: { equals: 'lots' } },
          { docId: { equals: String(lot.id) } },
          { action: { equals: 'update' } },
        ],
      },
      overrideAccess: true,
    })
    expect(log.totalDocs).toBe(1)
    expect(log.docs[0].diff).toEqual({ score: { from: 85.25, to: 85.5 } })
    expect(idOf(log.docs[0].user)).toBe(admin.id)
    await expect(
      payload.create({
        collection: 'audit-log',
        data: { collection: 'x', docId: '1', action: 'create' },
        ...as(admin),
      }),
    ).rejects.toThrow()
    await expect(payload.delete({ collection: 'audit-log', id: log.docs[0].id, ...as(admin) })).rejects.toThrow()
    await expect(payload.find({ collection: 'audit-log', ...as(buyerA) })).rejects.toThrow(/not allowed/)
  })

  it('site settings are public and subscribers are admin only', async () => {
    const s = await payload.findGlobal({ slug: 'site-settings', overrideAccess: false })
    expect(s.contactEmail).toBe('coffee@addisexporter.com')
    await payload.create({ collection: 'subscribers', data: { email: 's@test.dev' }, overrideAccess: true })
    await expect(payload.find({ collection: 'subscribers', overrideAccess: false })).rejects.toThrow(/not allowed/)
    await expect(payload.find({ collection: 'subscribers', ...as(buyerA) })).rejects.toThrow(/not allowed/)
  })

  // ---- M4: public offer list and sample requests -----------------------------------------------------------------
  const input = (lots: string[]) => ({
    name: 'Anna Keller',
    company: '',
    email: 'anna@example.com',
    country: 'Germany',
    shippingAddress: '1 Test Street, Berlin',
    message: '',
    consent: true as const,
    locale: 'en' as const,
    lots,
    website: '',
  })
  const lotDoc = async (lotId: string) =>
    (await payload.find({ collection: 'lots', where: { lotId: { equals: lotId } }, overrideAccess: true })).docs[0]

  it('sample request: stores the request with consent and records how the two emails went', async () => {
    const { submitSampleRequest } = await import('../../src/lib/sample-request-service')
    const sent: { to: string; subject: string }[] = []
    const before = await count('sample-requests')
    const r = await submitSampleRequest(
      payload,
      input(['TKM-AK-N-01', 'TKM-NAN-W-01']),
      async (m) => {
        sent.push(m)
        return { sent: true }
      },
      { MAIL_TO: 'team@example.com' },
    )
    expect(r.ok).toBe(true)
    expect(await count('sample-requests')).toBe(before + 1)
    expect(sent.map((m) => m.to)).toEqual(['team@example.com', 'anna@example.com'])
    const saved = (
      await payload.find({ collection: 'sample-requests', sort: '-createdAt', limit: 1, overrideAccess: true })
    ).docs[0]
    expect(saved.shippingAddress).toBe('1 Test Street, Berlin')
    expect(saved.consentAt).toBeTruthy()
    expect(saved.mailStatus).toBe('team: sent; buyer: sent')
    expect(saved.items).toHaveLength(2)
  })

  it('sample request: a mail failure is recorded but never loses the request', async () => {
    const { submitSampleRequest } = await import('../../src/lib/sample-request-service')
    const before = await count('sample-requests')
    const r = await submitSampleRequest(
      payload,
      input(['TKM-AK-N-01']),
      async () => ({ sent: false, reason: 'Resend answered 403' }),
      {},
    )
    expect(r).toMatchObject({ ok: true, mailSent: false })
    expect(await count('sample-requests')).toBe(before + 1)
    const saved = (
      await payload.find({ collection: 'sample-requests', sort: '-createdAt', limit: 1, overrideAccess: true })
    ).docs[0]
    expect(saved.mailStatus).toContain('not sent (Resend answered 403)')
  })

  it('sample request: unknown, unpublished and sold lots are refused and nothing is stored', async () => {
    const { submitSampleRequest } = await import('../../src/lib/sample-request-service')
    const noMail = async () => ({ sent: true })
    const before = await count('sample-requests')
    expect((await submitSampleRequest(payload, input(['NOPE-123']), noMail, {})).ok).toBe(false)

    const lot = await lotDoc('ATM-G1-W-01')
    await payload.update({ collection: 'lots', id: lot.id, data: { status: 'sold' }, overrideAccess: true })
    expect((await submitSampleRequest(payload, input(['ATM-G1-W-01']), noMail, {})).ok).toBe(false)
    await payload.update({
      collection: 'lots',
      id: lot.id,
      data: { status: 'available', published: false },
      overrideAccess: true,
    })
    expect((await submitSampleRequest(payload, input(['ATM-G1-W-01']), noMail, {})).ok).toBe(false)
    await payload.update({ collection: 'lots', id: lot.id, data: { published: true }, overrideAccess: true })
    expect(await count('sample-requests')).toBe(before)
  })

  it('offer list: only published lots reach the public pages, and filters work', async () => {
    const { getLots, getLot } = await import('../../src/lib/lots')
    const { parseFilters } = await import('../../src/lib/offer')
    const all = await getLots('en', parseFilters({}))
    expect(all.ok).toBe(true)
    const published = (
      await payload.count({ collection: 'lots', where: { published: { equals: true } }, overrideAccess: true })
    ).totalDocs
    expect(all.lots).toHaveLength(published)
    expect(published).toBeLessThan((await count('lots')) + 1)
    expect((await getLots('en', parseFilters({ process: 'Natural' }))).lots.every((l) => l.process === 'Natural')).toBe(
      true,
    )
    expect((await getLots('en', parseFilters({ tokuma: '1' }))).lots).toHaveLength(2)
    expect((await getLots('en', parseFilters({ minScore: '99' }))).lots).toHaveLength(0)

    const lot = await lotDoc('TKM-AK-N-01')
    await payload.update({ collection: 'lots', id: lot.id, data: { published: false }, overrideAccess: true })
    expect(await getLot('en', 'TKM-AK-N-01')).toBeNull()
    expect((await getLots('en', parseFilters({}))).lots).toHaveLength(published - 1)
    await payload.update({ collection: 'lots', id: lot.id, data: { published: true }, overrideAccess: true })
  })

  it('offer list: a producer name appears only after consent is on file and the producer allows it', async () => {
    const { getLot } = await import('../../src/lib/lots')
    expect((await getLot('en', 'TKM-AK-N-01'))?.producerName).toBeNull()
    await payload.update({
      collection: 'producers',
      id: producerId,
      data: { consentOnFile: true, showName: true },
      overrideAccess: true,
    })
    expect((await getLot('en', 'TKM-AK-N-01'))?.producerName).toBe('Abrar Keno')
    await payload.update({ collection: 'producers', id: producerId, data: { showName: false }, overrideAccess: true })
    expect((await getLot('en', 'TKM-AK-N-01'))?.producerName).toBeNull()
  })

  it('offer list: Tokuma lots read as producer-exported and producer-priced', async () => {
    const { getLot } = await import('../../src/lib/lots')
    const l = await getLot('en', 'TKM-AK-N-01')
    expect(l).toMatchObject({ isTokuma: true, exporterOfRecord: 'producer', pricing: 'set-by-producer' })
  })
  describe('visits (M5)', () => {
    const NOW = new Date('2026-12-15T09:00:00Z')
    const input = {
      session: 'cupping' as const,
      from: '2026-12-20',
      to: '2026-12-22',
      slot: 9,
      groupSize: 4,
      name: 'Anna Berg',
      email: 'anna@example.com',
      notes: 'Two roasters.',
      consent: true as const,
      locale: 'en' as const,
      timeZone: 'Asia/Kolkata',
      website: '',
    }
    const visitDoc = async (id: number | string) =>
      (await payload.findByID({ collection: 'visit-requests', id, depth: 0, overrideAccess: true })) as unknown as {
        id: number
        status: string
        icsToken: string
        from: string
        mailStatus?: string
        consentAt?: string
        session: string
        confirmedDate?: string
      }

    it('a public request is stored with consent, a private token, noon-UTC dates, and the mail outcome', async () => {
      delete process.env.RESEND_API_KEY
      const { submitVisitRequest } = await import('../../src/lib/visit-service')
      const sent: { to: string; subject: string }[] = []
      const r = await submitVisitRequest(
        payload,
        input,
        async (m) => {
          sent.push(m)
          return { sent: true }
        },
        { MAIL_TO: 'team@example.com', NEXT_PUBLIC_SITE_URL: 'https://site.test' },
        NOW,
      )
      expect(r.ok).toBe(true)
      if (!r.ok) return
      const id = Number(r.ref.replace('VR-', ''))
      const v = await visitDoc(id)
      expect(v.status).toBe('pending')
      expect(v.session).toBe('Cupping session')
      expect(v.icsToken).toMatch(/^[0-9a-f]{48}$/)
      expect(r.icsPath).toBe(`/api/visit-requests/${id}/ics?t=${v.icsToken}`)
      expect(v.from).toBe('2026-12-20T12:00:00.000Z')
      expect(v.consentAt).toBe(NOW.toISOString())
      expect(v.mailStatus).toBe('team: sent; buyer: sent')
      expect(sent.map((m) => m.to).sort()).toEqual(['anna@example.com', 'team@example.com'])
      expect(sent.find((m) => m.to === 'anna@example.com')?.subject).toContain(r.ref)
    })

    it('a mail failure is recorded but never loses the request', async () => {
      const { submitVisitRequest } = await import('../../src/lib/visit-service')
      const r = await submitVisitRequest(payload, input, async () => ({ sent: false, reason: 'down' }), {}, NOW)
      expect(r.ok && r.mailSent).toBe(false)
      if (!r.ok) return
      expect((await visitDoc(r.ref.replace('VR-', ''))).mailStatus).toBe(
        'team: not sent (down); buyer: not sent (down)',
      )
    })

    it('bad dates are refused and nothing is stored', async () => {
      const { submitVisitRequest } = await import('../../src/lib/visit-service')
      const before = await count('visit-requests')
      const r = await submitVisitRequest(
        payload,
        { ...input, from: '2026-12-10', to: '2026-12-12' },
        undefined,
        {},
        NOW,
      )
      expect(r).toEqual({ ok: false, error: 'dates', detail: 'past' })
      expect(await count('visit-requests')).toBe(before)
    })

    it('staff cannot approve without a confirmed date; with one, the guest is emailed once with a calendar file', async () => {
      delete process.env.RESEND_API_KEY
      const { submitVisitRequest } = await import('../../src/lib/visit-service')
      const r = await submitVisitRequest(payload, input, async () => ({ sent: true }), {}, NOW)
      if (!r.ok) throw new Error('setup failed')
      const id = Number(r.ref.replace('VR-', ''))

      await expect(
        payload.update({ collection: 'visit-requests', id, data: { status: 'approved' }, ...as(admin) }),
      ).rejects.toThrow(/confirmed date/i)
      expect((await visitDoc(id)).status).toBe('pending')

      await payload.update({
        collection: 'visit-requests',
        id,
        data: { status: 'approved', confirmedDate: '2026-12-21T12:00:00.000Z', staffNote: 'Please bring ID.' },
        ...as(admin),
      })
      let v = await visitDoc(id)
      expect(v.status).toBe('approved')
      // No Resend key in the test run, so the outcome is "not sent", and it is written for staff to read.
      expect(v.mailStatus).toBe('approved: not sent (RESEND_API_KEY is not set)')

      // Moving on to completed sends nothing and leaves the earlier outcome alone.
      await payload.update({ collection: 'visit-requests', id, data: { status: 'completed' }, ...as(admin) })
      v = await visitDoc(id)
      expect(v.mailStatus).toBe('approved: not sent (RESEND_API_KEY is not set)')
    })

    it('the decision mail carries a CONFIRMED or CANCELLED calendar file built from the stored record', async () => {
      const { submitVisitRequest, sendDecision } = await import('../../src/lib/visit-service')
      const r = await submitVisitRequest(payload, input, async () => ({ sent: true }), {}, NOW)
      if (!r.ok) throw new Error('setup failed')
      const id = Number(r.ref.replace('VR-', ''))
      await payload.update({
        collection: 'visit-requests',
        id,
        data: { status: 'approved', confirmedDate: '2026-12-21T12:00:00.000Z' },
        ...as(admin),
      })
      const doc = (await visitDoc(id)) as never
      const mails: { attachments?: { content: string }[]; subject: string }[] = []
      const send = async (m: (typeof mails)[number]) => {
        mails.push(m)
        return { sent: true }
      }
      expect(await sendDecision(doc, 'approved', send as never, {})).toBe('approved: sent')
      expect(await sendDecision(doc, 'declined', send as never, {})).toBe('declined: sent')
      const ics = (i: number) => Buffer.from(mails[i].attachments?.[0].content ?? '', 'base64').toString()
      expect(ics(0)).toContain('STATUS:CONFIRMED')
      expect(ics(0)).toContain('DTSTART:20261221T060000Z')
      expect(ics(1)).toContain('STATUS:CANCELLED')
      expect(mails[0].subject).toContain('confirmed')
    })

    it('a decline is recorded, and a failing mail send can never throw out of the status change', async () => {
      const { sendDecision } = await import('../../src/lib/visit-service')
      const r = await sendDecision({} as never, 'approved', async () => {
        throw new Error('boom')
      })
      expect(r).toMatch(/^approved: not sent/)
    })

    it('the calendar link works only with the right id and token, and every failure looks the same', async () => {
      const { submitVisitRequest } = await import('../../src/lib/visit-service')
      const { GET } = await import('../../src/app/(site)/api/visit-requests/[id]/ics/route')
      const r = await submitVisitRequest(payload, input, async () => ({ sent: true }), {}, NOW)
      if (!r.ok) throw new Error('setup failed')
      const id = r.ref.replace('VR-', '')
      const token = r.icsPath.split('t=')[1]
      const call = (idv: string, t: string, ip: string) =>
        GET(new Request(`http://x/api/visit-requests/${idv}/ics?t=${t}`, { headers: { 'x-forwarded-for': ip } }), {
          params: Promise.resolve({ id: idv }),
        })

      const ok = await call(id, token, '10.7.0.1')
      expect(ok.status).toBe(200)
      expect(ok.headers.get('content-type')).toContain('text/calendar')
      expect(ok.headers.get('cache-control')).toContain('no-store')
      expect(await ok.text()).toContain('STATUS:TENTATIVE')

      const wrong = await call(id, 'a'.repeat(48), '10.7.0.2')
      const unknown = await call('99999999', token, '10.7.0.3')
      const junk = await call('1%20OR%201=1', token, '10.7.0.4')
      const short = await call(id, 'abc', '10.7.0.5')
      for (const res of [wrong, unknown, junk, short]) expect(res.status).toBe(404)
      expect(await wrong.text()).toBe(await unknown.text())
    })

    it('the public request API validates, stores, and ignores a bot', async () => {
      const { POST } = await import('../../src/app/(site)/api/visit-requests/route')
      const post = (body: unknown, ip: string) =>
        POST(
          new Request('http://x/api/visit-requests', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
            body: JSON.stringify(body),
          }),
        )
      const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)
      const body = { ...input, from: day(10), to: day(12) }
      const before = await count('visit-requests')

      const okRes = await post(body, '10.8.0.1')
      expect(okRes.status).toBe(200)
      const j = (await okRes.json()) as { ok: boolean; ref: string; icsPath: string }
      expect(j.ref).toMatch(/^VR-\d+$/)
      expect(j.icsPath).toContain('/ics?t=')
      expect(await count('visit-requests')).toBe(before + 1)

      expect((await post({ ...body, consent: false }, '10.8.0.2')).status).toBe(422)
      expect((await post({ ...body, status: 'approved', slot: 3 }, '10.8.0.3')).status).toBe(422)
      expect((await post({ ...body, from: day(-5), to: day(-3) }, '10.8.0.4')).status).toBe(422)
      const bot = await post({ ...body, website: 'http://spam.example' }, '10.8.0.5')
      expect(((await bot.json()) as { ref: string }).ref).toBe('VR-0')
      expect(await count('visit-requests')).toBe(before + 1)

      // A guest cannot set their own status through the public form, even if they try.
      const stored = await payload.find({
        collection: 'visit-requests',
        where: { id: { equals: Number(j.ref.replace('VR-', '')) } },
        overrideAccess: true,
      })
      expect(stored.docs[0].status).toBe('pending')
    })
  })
  describe('quotes and uploads (M6)', () => {
    const NOW = new Date('2026-12-15T09:00:00Z')
    const fields = {
      type: 'bag' as const,
      name: 'Anna Berg',
      company: 'Berg Roasters',
      email: 'anna@example.com',
      spec: 'Printed jute bags for the March shipment.',
      consent: true as const,
      locale: 'en' as const,
      website: '',
    }
    const png = async () => {
      const sharp = (await import('sharp')).default
      return sharp({ create: { width: 60, height: 80, channels: 3, background: '#2d6a4f' } })
        .png()
        .toBuffer()
    }
    const GOOD_SVG =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#b3122e"/></svg>'
    const BAD_SVG =
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect width="1" height="1"/></svg>'

    it('stores a quote with its cleaned pictures, the design, consent and the mail outcome', async () => {
      const { submitQuoteRequest } = await import('../../src/lib/quote-service')
      const { cleanUpload } = await import('../../src/lib/upload-check')
      const { DEFAULT_DESIGN } = await import('../../src/lib/bag')
      const preview = await cleanUpload(await png())
      const logo = await cleanUpload(Buffer.from(GOOD_SVG))
      if (!preview.ok || !logo.ok) throw new Error('setup failed')
      const sent: { to: string; attachments?: unknown[] }[] = []
      const r = await submitQuoteRequest(
        payload,
        { ...fields, design: { ...DEFAULT_DESIGN, brandLine: 'Café Addis', hasLogo: true } },
        [
          { kind: 'preview', originalName: '../../bag preview.png', file: preview.file },
          { kind: 'logo', originalName: 'logo.svg', file: logo.file },
        ],
        async (m) => {
          sent.push(m)
          return { sent: true }
        },
        { MAIL_TO: 'team@example.com' },
        NOW,
      )
      expect(r).toMatchObject({ ok: true, files: 2, mailSent: true })
      const id = Number(r.ref.replace('QR-', ''))
      const q = (await payload.findByID({
        collection: 'quote-requests',
        id,
        depth: 1,
        overrideAccess: true,
      })) as unknown as {
        files: { kind: string; mimeType: string; originalName: string; filename: string }[]
        design: { brandLine: string }
        consentAt: string
        mailStatus: string
        status: string
      }
      expect(q.status).toBe('pending')
      expect(q.design.brandLine).toBe('Café Addis')
      expect(q.consentAt).toBe(NOW.toISOString())
      expect(q.mailStatus).toBe('team: sent; buyer: sent')
      expect(q.files.map((f) => f.kind)).toEqual(['preview', 'logo'])
      expect(q.files.every((f) => f.mimeType === 'image/png')).toBe(true)
      expect(q.files[0].originalName).toBe('bag-preview.png')
      // the stored bytes on disk are the cleaned PNG, never the SVG that was sent
      const fs = await import('node:fs/promises')
      const path = await import('node:path')
      const bytes = await fs.readFile(path.resolve(process.cwd(), '.uploads', 'quote-files', q.files[1].filename))
      expect(bytes.subarray(0, 4).toString('hex')).toBe('89504e47')
      expect(bytes.includes(Buffer.from('<svg'))).toBe(false)
      // team mail carries both pictures; the buyer's confirmation carries none
      const team = sent.find((m) => m.to === 'team@example.com')
      expect(team?.attachments).toHaveLength(2)
      expect(sent.find((m) => m.to === 'anna@example.com')?.attachments).toBeUndefined()
    })

    it('a mail failure is recorded but never loses the quote', async () => {
      const { submitQuoteRequest } = await import('../../src/lib/quote-service')
      const r = await submitQuoteRequest(
        payload,
        { ...fields, type: 'milling' },
        [],
        async () => ({ sent: false, reason: 'down' }),
        {},
        NOW,
      )
      expect(r.mailSent).toBe(false)
      const q = (await payload.findByID({
        collection: 'quote-requests',
        id: Number(r.ref.replace('QR-', '')),
        overrideAccess: true,
      })) as unknown as { mailStatus: string }
      expect(q.mailStatus).toBe('team: not sent (down); buyer: not sent (down)')
    })

    it('if the quote cannot be saved, the pictures stored for it are removed again', async () => {
      const { submitQuoteRequest } = await import('../../src/lib/quote-service')
      const { cleanUpload } = await import('../../src/lib/upload-check')
      const p = await cleanUpload(await png())
      if (!p.ok) throw new Error('setup failed')
      const before = [await count('quote-files'), await count('quote-requests')]
      await expect(
        submitQuoteRequest(
          payload,
          { ...fields, type: 'not-a-type' as never },
          [{ kind: 'preview', originalName: 'a.png', file: p.file }],
          async () => ({ sent: true }),
          {},
          NOW,
        ),
      ).rejects.toThrow()
      expect([await count('quote-files'), await count('quote-requests')]).toEqual(before)
    })

    it('quotes and pictures are private: the public and other buyers see none, admins see all', async () => {
      const anon = { overrideAccess: false } as const
      const files = await payload.find({ collection: 'quote-files', ...anon }).catch(() => ({ totalDocs: 0 }))
      const quotes = await payload.find({ collection: 'quote-requests', ...anon }).catch(() => ({ totalDocs: 0 }))
      expect([files.totalDocs, quotes.totalDocs]).toEqual([0, 0])
      expect((await payload.find({ collection: 'quote-files', ...as(buyerB) })).totalDocs).toBe(0)
      expect((await payload.find({ collection: 'quote-requests', ...as(buyerB) })).totalDocs).toBe(0)
      expect((await payload.find({ collection: 'quote-files', ...as(admin) })).totalDocs).toBeGreaterThan(0)
      // and nobody can push a picture of a type the site never stores
      await expect(
        payload.create({
          collection: 'quote-files',
          data: {},
          file: {
            data: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
            mimetype: 'image/svg+xml',
            name: 'x.svg',
            size: 40,
          },
          overrideAccess: true,
        }),
      ).rejects.toThrow()
    })

    const call = async (
      parts: Record<string, string | { name: string; type: string; data: Buffer | string }[]>,
      ip: string,
    ) => {
      const { POST } = await import('../../src/app/(site)/api/quotes/route')
      const form = new FormData()
      for (const [k, v] of Object.entries(parts)) {
        if (typeof v === 'string') form.set(k, v)
        else for (const f of v) form.append(k, new Blob([f.data as BlobPart], { type: f.type }), f.name)
      }
      return POST(
        new Request('http://x/api/quotes', { method: 'POST', body: form, headers: { 'x-forwarded-for': ip } }),
      )
    }
    const text = {
      type: 'bag',
      name: 'Anna Berg',
      email: 'anna@example.com',
      spec: 'Printed jute bags please.',
      consent: 'true',
      locale: 'en',
    }

    it('API: a valid SVG logo is accepted and stored as a PNG', async () => {
      const before = await count('quote-files')
      const res = await call(
        { ...text, logo: [{ name: 'logo.svg', type: 'image/svg+xml', data: GOOD_SVG }] },
        '10.4.0.1',
      )
      expect(res.status).toBe(200)
      const j = (await res.json()) as { ok: boolean; ref: string; files: number }
      expect([j.ok, j.files]).toEqual([true, 1])
      expect(await count('quote-files')).toBe(before + 1)
    })

    it('API: a script-laden SVG is refused with a reason and nothing is stored', async () => {
      const before = [await count('quote-files'), await count('quote-requests')]
      const res = await call(
        { ...text, logo: [{ name: 'logo.svg', type: 'image/svg+xml', data: BAD_SVG }] },
        '10.4.0.2',
      )
      expect(res.status).toBe(422)
      expect(await res.json()).toMatchObject({ ok: false, error: 'file', field: 'logo' })
      expect([await count('quote-files'), await count('quote-requests')]).toEqual(before)
    })

    it('API: a disguised file, too many files, an oversize file and a bad design are refused', async () => {
      const before = [await count('quote-files'), await count('quote-requests')]
      const pdf = { name: 'logo.png', type: 'image/png', data: '%PDF-1.7 not a picture at all' }
      expect((await call({ ...text, logo: [pdf] }, '10.4.0.3')).status).toBe(422)
      const p = { name: 'a.png', type: 'image/png', data: await png() }
      expect((await call({ ...text, attachment: [p, p, p, p] }, '10.4.0.4')).status).toBe(422)
      const big = { name: 'a.png', type: 'image/png', data: Buffer.alloc(3_100_000, 1) }
      expect((await call({ ...text, attachment: [big] }, '10.4.0.5')).status).toBe(422)
      expect((await call({ ...text, design: '{"textInk":"pink"}' }, '10.4.0.6')).status).toBe(422)
      expect((await call({ ...text, consent: 'false' }, '10.4.0.7')).status).toBe(422)
      expect([await count('quote-files'), await count('quote-requests')]).toEqual(before)
    })

    it('API: a bot filling the hidden field gets a normal answer and nothing is stored', async () => {
      const before = await count('quote-requests')
      const res = await call({ ...text, website: 'http://spam.example' }, '10.4.0.8')
      expect(((await res.json()) as { ref: string }).ref).toBe('QR-0')
      expect(await count('quote-requests')).toBe(before)
    })

    it('API: a guest cannot set the status, and a flood is slowed down', async () => {
      const res = await call({ ...text, status: 'approved' }, '10.4.0.9')
      const id = Number(((await res.json()) as { ref: string }).ref.replace('QR-', ''))
      expect(
        ((await payload.findByID({ collection: 'quote-requests', id, overrideAccess: true })) as { status: string })
          .status,
      ).toBe('pending')
      const codes: number[] = []
      for (let i = 0; i < 7; i++) codes.push((await call({ ...text, consent: 'false' }, '10.4.1.1')).status)
      expect(codes.at(-1)).toBe(429)
    })
  })
  describe('Trace IQ webhook and readings (M7)', () => {
    const SECRET = 'm7-webhook-secret-for-tests-only'
    const base = Math.floor((Date.now() - 2 * 86_400_000) / 1_800_000) * 1_800_000
    const iso = (k: number) => new Date(base + k * 1_800_000).toISOString()
    let shipmentId: number
    let tokenA: string
    let tokenB: string
    let adminToken: string
    let ipN = 0

    const post = async (
      body: unknown,
      opts: { secret?: string | null; ts?: string; sig?: string | null; raw?: string; ip?: string } = {},
    ) => {
      const { sign } = await import('../../src/lib/trace-webhook')
      const { POST } = await import('../../src/app/(site)/api/trace-iq/webhook/route')
      const raw = opts.raw ?? JSON.stringify(body)
      const ts = opts.ts ?? String(Math.floor(Date.now() / 1000))
      const headers: Record<string, string> = {
        'x-forwarded-for': opts.ip ?? `10.7.0.${++ipN}`,
        'content-type': 'application/json',
      }
      headers['x-traceiq-timestamp'] = ts
      if (opts.sig !== null) headers['x-traceiq-signature'] = opts.sig ?? sign(opts.secret ?? SECRET, ts, raw)
      return POST(new Request('http://x/api/trace-iq/webhook', { method: 'POST', body: raw, headers }))
    }
    const stored = async () =>
      (
        await payload.count({
          collection: 'readings',
          where: { shipment: { equals: shipmentId } },
          overrideAccess: true,
        })
      ).totalDocs
    const good = (k: number, t = 21.5) => ({ at: iso(k), temperatureC: t, humidityRH: 55, lat: 9.03, lng: 38.75 })

    beforeAll(async () => {
      process.env.TRACE_IQ_WEBHOOK_SECRET = SECRET
      const contract = await payload.create({
        collection: 'contracts',
        data: { reference: 'M7-C1', buyer: buyerA.id, status: 'active' } as never,
        overrideAccess: true,
      })
      const sh = await payload.create({
        collection: 'shipments',
        data: {
          deviceId: 'TQ-M7-1',
          route: 'Addis Ababa to Hamburg',
          contract: contract.id,
          status: 'planned',
        } as never,
        overrideAccess: true,
      })
      shipmentId = sh.id as number
      const login = async (email: string) =>
        (await payload.login({ collection: 'users', data: { email, password: 'Test-pass-12345' } })).token as string
      tokenA = await login('a@test.dev')
      tokenB = await login('b@test.dev')
      adminToken = await login('admin@test.dev')
    })

    it('is off (503) when no secret is set, and stores nothing', async () => {
      delete process.env.TRACE_IQ_WEBHOOK_SECRET
      const res = await post({ deviceId: 'TQ-M7-1', readings: [good(0)] })
      process.env.TRACE_IQ_WEBHOOK_SECRET = SECRET
      expect(res.status).toBe(503)
      expect(await stored()).toBe(0)
    })

    it('refuses a missing, wrong, tampered or stale signature (401) and stores nothing', async () => {
      const body = { deviceId: 'TQ-M7-1', readings: [good(0)] }
      expect((await post(body, { sig: null })).status).toBe(401)
      expect((await post(body, { secret: 'a-different-secret' })).status).toBe(401)
      expect((await post(body, { sig: 'sha256=deadbeef' })).status).toBe(401)
      const { sign } = await import('../../src/lib/trace-webhook')
      const signedRaw = JSON.stringify(body)
      const ts = String(Math.floor(Date.now() / 1000))
      // a valid signature for a different body cannot be reused
      const other = await post(body, {
        raw: JSON.stringify({ ...body, deviceId: 'TQ-OTHER' }),
        sig: sign(SECRET, ts, signedRaw),
        ts,
      })
      expect(other.status).toBe(401)
      const old = String(Math.floor(Date.now() / 1000) - 3600)
      const stale = await post(body, { ts: old })
      expect(stale.status).toBe(401)
      expect(((await stale.json()) as { error: string }).error).toBe('stale-timestamp')
      expect(await stored()).toBe(0)
    })

    it('stores readings from a signed request (204), and the shipment moves to in-transit', async () => {
      const res = await post({ deviceId: 'TQ-M7-1', readings: [good(0, 21), good(1, 22), good(2, 23)] })
      expect(res.status).toBe(204)
      expect(await stored()).toBe(3)
      const sh = (await payload.findByID({
        collection: 'shipments',
        id: shipmentId,
        overrideAccess: true,
      })) as unknown as { status: string }
      expect(sh.status).toBe('in-transit')
      const rows = await payload.find({
        collection: 'readings',
        where: { shipment: { equals: shipmentId } },
        sort: 'at',
        overrideAccess: true,
      })
      expect(rows.docs.map((r) => r.temperatureC)).toEqual([21, 22, 23])
      expect(rows.docs[0].humidityRH).toBe(55)
    })

    it('sending the same readings again changes nothing, and a duplicate inside one request is stored once', async () => {
      expect((await post({ deviceId: 'TQ-M7-1', readings: [good(0, 21), good(1, 22), good(2, 23)] })).status).toBe(204)
      expect(await stored()).toBe(3)
      expect((await post({ deviceId: 'TQ-M7-1', readings: [good(3, 24), good(3, 24.5), good(4, 25)] })).status).toBe(
        204,
      )
      expect(await stored()).toBe(5)
    })

    it('the database itself refuses two readings for one device at one moment', async () => {
      await expect(
        payload.create({
          collection: 'readings',
          data: { shipment: shipmentId, at: iso(0), temperatureC: 1 } as never,
          overrideAccess: true,
        }),
      ).rejects.toThrow()
      expect(await stored()).toBe(5)
    })

    it('two identical requests at the same time store each reading once', async () => {
      const body = { deviceId: 'TQ-M7-1', readings: [good(10), good(11), good(12), good(13)] }
      const [a, b] = await Promise.all([post(body), post(body)])
      expect([a.status, b.status]).toEqual([204, 204])
      expect(await stored()).toBe(9)
    })

    it('an unknown device is 404, a bad payload is 400, and an out-of-range time rejects the whole request', async () => {
      expect((await post({ deviceId: 'TQ-NOPE', readings: [good(20)] })).status).toBe(404)
      const bad = await post({ deviceId: 'TQ-M7-1', readings: [{ at: iso(20), temperatureC: 900 }] })
      expect(bad.status).toBe(400)
      expect(((await bad.json()) as { error: string }).error).toBe('invalid-payload')
      expect((await post(null, { raw: '{not json' })).status).toBe(400)
      const future = new Date(Date.now() + 86_400_000).toISOString()
      const late = await post({ deviceId: 'TQ-M7-1', readings: [good(21), { at: future, temperatureC: 20 }] })
      expect(late.status).toBe(400)
      expect(((await late.json()) as { index: number }).index).toBe(1)
      expect(await stored()).toBe(9) // the good reading in the same request was not stored either
    })

    it('a request over the size limit is 413 before anything is read', async () => {
      const res = await post(null, { raw: 'x'.repeat(260_000), sig: 'sha256=00' })
      expect(res.status).toBe(413)
    })

    it('slows down a flood from one address (429)', async () => {
      const codes: number[] = []
      for (let i = 0; i < 125; i++)
        codes.push((await post({ deviceId: 'TQ-NOPE', readings: [good(30)] }, { ip: '10.7.9.9' })).status)
      expect(codes.slice(0, 120).every((c) => c === 404)).toBe(true)
      expect(codes.at(-1)).toBe(429)
    })

    const get = async (id: string, token: string | null, qs = '') => {
      const { GET } = await import('../../src/app/(site)/api/shipments/[id]/readings/route')
      const headers: Record<string, string> = {}
      if (token) headers.authorization = `JWT ${token}`
      return GET(new Request(`http://x/api/shipments/${id}/readings${qs}`, { headers }), {
        params: Promise.resolve({ id }),
      })
    }

    it('readings API: needs a sign-in (401)', async () => {
      expect((await get(String(shipmentId), null)).status).toBe(401)
    })

    it('readings API: the buyer on the contract gets the readings in time order; another buyer gets 404', async () => {
      const res = await get(String(shipmentId), tokenA)
      expect(res.status).toBe(200)
      expect(res.headers.get('cache-control')).toMatch(/no-store/)
      const j = (await res.json()) as { deviceId: string; readings: { at: string; temperatureC: number }[] }
      expect(j.deviceId).toBe('TQ-M7-1')
      expect(j.readings).toHaveLength(9)
      const times = j.readings.map((r) => Date.parse(r.at))
      expect(times).toEqual([...times].sort((a, b) => a - b))
      expect((await get(String(shipmentId), tokenB)).status).toBe(404)
      expect((await get(String(shipmentId), adminToken)).status).toBe(200)
    })

    it('readings API: from and to narrow the range; bad dates and ids are refused', async () => {
      const r = await get(
        String(shipmentId),
        tokenA,
        `?from=${encodeURIComponent(iso(2))}&to=${encodeURIComponent(iso(4))}`,
      )
      expect(((await r.json()) as { readings: unknown[] }).readings).toHaveLength(3)
      expect((await get(String(shipmentId), tokenA, '?from=tomorrow')).status).toBe(400)
      expect((await get('abc', tokenA)).status).toBe(404)
      expect((await get('999999', tokenA)).status).toBe(404)
    })
  })

  describe('portal: own data only (M8)', () => {
    let producerB: U
    let producer2Id: number
    let ownLotId: number
    let otherLotId: number
    let cA: number
    let cB: number
    let sA: number
    let sB: number
    const base = Date.UTC(2026, 10, 1, 21, 0)
    const at = (k: number) => new Date(base + k * 1_800_000).toISOString()
    const mk = async (collection: string, data: Record<string, unknown>) =>
      (await payload.create({
        collection: collection as never,
        data: data as never,
        overrideAccess: true,
      })) as unknown as {
        id: number
      }
    const lotRow = async (id: number) =>
      (await payload.findByID({ collection: 'lots', id, depth: 0, overrideAccess: true })) as unknown as Record<
        string,
        unknown
      >

    beforeAll(async () => {
      producer2Id = (await mk('producers', { name: 'Other Producer M8' })).id
      producerB = await user('prod-b@test.dev', { role: 'producer', producer: producer2Id })
      ownLotId = (
        await mk('lots', {
          lotId: 'M8-OWN',
          name: 'Own lot',
          process: 'Washed',
          producer: producerId,
          bags: 50,
          status: 'available',
          pricing: 'on-request',
        })
      ).id
      otherLotId = (
        await mk('lots', { lotId: 'M8-OTH', name: 'Other lot', process: 'Natural', producer: producer2Id, bags: 9 })
      ).id
      cA = (await mk('contracts', { reference: 'M8-C-A', buyer: buyerA.id, status: 'active' })).id
      cB = (await mk('contracts', { reference: 'M8-C-B', buyer: buyerB.id, status: 'active' })).id
      sA = (await mk('shipments', { deviceId: 'M8-DEV-A', route: 'A route', contract: cA })).id
      sB = (await mk('shipments', { deviceId: 'M8-DEV-B', route: 'B route', contract: cB })).id
      for (const [s, n] of [
        [sA, 3],
        [sB, 2],
      ] as const)
        for (let k = 0; k < n; k++)
          await mk('readings', { shipment: s, at: at(k), temperatureC: 20 + k, humidityRH: 60, lat: 10 + k, lng: 40 })
    })

    const asSession = (u: U) => ({ ...u, email: String(u.email ?? ''), producer: u.producer }) as never

    it('a buyer sees their own contracts, shipments and latest reading, and nothing of another buyer', async () => {
      const { loadBuyerOverview } = await import('../../src/lib/portal-data')
      const a = await loadBuyerOverview(payload, asSession(buyerA))
      const b = await loadBuyerOverview(payload, asSession(buyerB))
      // Earlier tests also gave these buyers contracts, so check membership, not the whole list.
      expect(a.contracts.map((c) => c.reference)).toContain('M8-C-A')
      expect(a.contracts.map((c) => c.reference)).not.toContain('M8-C-B')
      expect(b.contracts.map((c) => c.reference)).toContain('M8-C-B')
      expect(b.contracts.map((c) => c.reference)).not.toContain('M8-C-A')
      expect(a.shipments.map((s) => s.deviceId)).toContain('M8-DEV-A')
      expect(a.shipments.map((s) => s.deviceId)).not.toContain('M8-DEV-B')
      expect(b.shipments.map((s) => s.deviceId)).toContain('M8-DEV-B')
      expect(b.shipments.map((s) => s.deviceId)).not.toContain('M8-DEV-A')
      expect(a.shipments.find((s) => s.deviceId === 'M8-DEV-A')?.latest?.temperatureC).toBe(22)
      expect(b.shipments.find((s) => s.deviceId === 'M8-DEV-B')?.latest?.temperatureC).toBe(21)
    })

    it('a shipment page loads readings in time order for its buyer only; not-yours and missing look the same', async () => {
      const { loadShipment } = await import('../../src/lib/portal-data')
      const mine = await loadShipment(payload, asSession(buyerA), sA)
      expect(mine?.deviceId).toBe('M8-DEV-A')
      expect(mine?.contractRef).toBe('M8-C-A')
      expect(mine?.readings.map((r) => r.temperatureC)).toEqual([20, 21, 22])
      expect(await loadShipment(payload, asSession(buyerA), sB)).toBeNull()
      expect(await loadShipment(payload, asSession(buyerB), sA)).toBeNull()
      expect(await loadShipment(payload, asSession(buyerA), 99999999)).toBeNull()
      expect(await loadShipment(payload, asSession(producerUser), sA)).toBeNull()
      expect((await loadShipment(payload, asSession(admin), sB))?.readings).toHaveLength(2)
    })

    it('a buyer cannot change a contract, a shipment, a reading or a lot', async () => {
      await expect(
        payload.update({ collection: 'contracts', id: cA, data: { status: 'completed' }, ...as(buyerA) }),
      ).rejects.toThrow()
      await expect(
        payload.update({ collection: 'shipments', id: sA, data: { route: 'hacked' }, ...as(buyerA) }),
      ).rejects.toThrow()
      await expect(
        payload.update({ collection: 'lots', id: ownLotId, data: { bags: 1 }, ...as(buyerA) }),
      ).rejects.toThrow()
      expect((await lotRow(ownLotId)).bags).toBe(50)
    })

    it('a buyer cannot promote their own account', async () => {
      await payload.update({
        collection: 'users',
        id: buyerA.id,
        data: { name: 'Buyer A', role: 'admin', approvedBuyer: true, producer: producerId } as never,
        ...as(buyerA),
      })
      const me = (await payload.findByID({
        collection: 'users',
        id: buyerA.id,
        depth: 0,
        overrideAccess: true,
      })) as unknown as U
      expect(me.role).toBe('buyer')
      expect(me.approvedBuyer).toBeFalsy()
      expect(me.producer ?? null).toBeNull()
      expect(me.name).toBe('Buyer A')
    })

    it('a producer sees only their own producer record and lots, including unpublished ones', async () => {
      const { loadProducerOverview } = await import('../../src/lib/portal-data')
      const a = await loadProducerOverview(payload, asSession(producerUser))
      const b = await loadProducerOverview(payload, asSession(producerB))
      expect(a.lots.map((l) => l.lotId)).toContain('M8-OWN')
      expect(a.lots.map((l) => l.lotId)).not.toContain('M8-OTH')
      expect(b.lots.map((l) => l.lotId)).toEqual(['M8-OTH'])
      expect(b.producer?.name).toBe('Other Producer M8')
      const none = await loadProducerOverview(payload, asSession(buyerA))
      expect(none).toEqual({ producer: null, lots: [] })
    })

    it('a producer can change the bags and availability of their own lot, and the audit log records who and what', async () => {
      await payload.update({
        collection: 'lots',
        id: ownLotId,
        data: { bags: 35, status: 'reserved' },
        ...as(producerUser),
      })
      const row = await lotRow(ownLotId)
      expect([row.bags, row.status]).toEqual([35, 'reserved'])
      const log = await payload.find({
        collection: 'audit-log',
        where: { and: [{ collection: { equals: 'lots' } }, { docId: { equals: String(ownLotId) } }] },
        sort: '-createdAt',
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      const entry = log.docs[0] as unknown as { action: string; user: number; diff: Record<string, unknown> }
      expect(entry.action).toBe('update')
      expect(entry.user).toBe(producerUser.id)
      expect(Object.keys(entry.diff).sort()).toEqual(['bags', 'status'])
    })

    it('sending the whole record back with only the bags changed still works (what Payload hands the hooks)', async () => {
      const full = await lotRow(ownLotId)
      await payload.update({
        collection: 'lots',
        id: ownLotId,
        data: { ...full, bags: 20 } as never,
        ...as(producerUser),
      })
      expect((await lotRow(ownLotId)).bags).toBe(20)
    })

    it.each([
      ['the price setting', { pricing: 'set-by-producer' }],
      ['publishing', { published: true }],
      ['sign-off', { signOffStatus: 'approved' }],
      ['the exporter of record', { exporterOfRecord: 'producer' }],
      ['the Tokuma flag', { isTokuma: true }],
      ['the lot name', { name: 'Renamed' }],
      ['the score', { score: 99 }],
      ['the owner (handing the lot to another producer)', { producer: 0 }],
    ])('a producer cannot change %s, even together with an allowed field', async (_label, change) => {
      const before = await lotRow(ownLotId)
      const data = 'producer' in change ? { producer: producer2Id, bags: 11 } : { ...change, bags: 11 }
      await expect(
        payload.update({ collection: 'lots', id: ownLotId, data: data as never, ...as(producerUser) }),
      ).rejects.toThrow(/Producers can change only bags and status/)
      const after = await lotRow(ownLotId)
      expect(after).toEqual(before)
    })

    it('saving without changing anything succeeds and logs nothing', async () => {
      const row = await lotRow(ownLotId)
      const n = (
        await payload.count({
          collection: 'audit-log',
          where: { docId: { equals: String(ownLotId) } },
          overrideAccess: true,
        })
      ).totalDocs
      await payload.update({
        collection: 'lots',
        id: ownLotId,
        data: { bags: row.bags, status: row.status } as never,
        ...as(producerUser),
      })
      const m = (
        await payload.count({
          collection: 'audit-log',
          where: { docId: { equals: String(ownLotId) } },
          overrideAccess: true,
        })
      ).totalDocs
      expect(m).toBe(n)
    })

    it('a refused edit leaves no audit entry', async () => {
      const n = (
        await payload.count({
          collection: 'audit-log',
          where: { docId: { equals: String(ownLotId) } },
          overrideAccess: true,
        })
      ).totalDocs
      await expect(
        payload.update({ collection: 'lots', id: ownLotId, data: { published: true }, ...as(producerUser) }),
      ).rejects.toThrow()
      const m = (
        await payload.count({
          collection: 'audit-log',
          where: { docId: { equals: String(ownLotId) } },
          overrideAccess: true,
        })
      ).totalDocs
      expect(m).toBe(n)
    })

    it('a producer cannot touch another producer’s lot, create a lot, or delete one', async () => {
      await expect(
        payload.update({ collection: 'lots', id: otherLotId, data: { bags: 1 }, ...as(producerUser) }),
      ).rejects.toThrow()
      expect((await lotRow(otherLotId)).bags).toBe(9)
      await expect(
        payload.create({
          collection: 'lots',
          data: { lotId: 'M8-NEW', name: 'x', process: 'Washed', producer: producerId } as never,
          ...as(producerUser),
        }),
      ).rejects.toThrow()
      await expect(payload.delete({ collection: 'lots', id: ownLotId, ...as(producerUser) })).rejects.toThrow()
      expect((await lotRow(ownLotId)).lotId).toBe('M8-OWN')
    })

    it('a producer cannot read contracts, shipments or readings', async () => {
      for (const collection of ['contracts', 'shipments', 'readings'] as const) {
        const r = await payload.find({ collection, ...as(producerUser) })
        expect(r.totalDocs).toBe(0)
      }
    })

    it('staff can still edit every lot field, and the edit is logged', async () => {
      await payload.update({
        collection: 'lots',
        id: ownLotId,
        data: { score: 88, pricing: 'on-request' },
        req: { user: { ...admin, collection: 'users' } } as never,
        overrideAccess: false,
      })
      expect((await lotRow(ownLotId)).score).toBe(88)
    })

    it('a request sent while signed in belongs to that account; an anonymous one belongs to nobody', async () => {
      delete process.env.RESEND_API_KEY
      const { submitVisitRequest } = await import('../../src/lib/visit-service')
      const { loadBuyerOverview } = await import('../../src/lib/portal-data')
      const input = {
        session: 'cupping' as const,
        from: '2026-12-20',
        to: '2026-12-22',
        slot: 9,
        groupSize: 2,
        name: 'Portal Tester',
        email: 'portal@example.com',
        notes: '',
        consent: true as const,
        locale: 'en' as const,
        timeZone: 'Africa/Nairobi',
        website: '',
      }
      const send = async () => ({ sent: false as const, reason: 'test' })
      const now = new Date('2026-12-15T09:00:00Z')
      const mine = await submitVisitRequest(payload, input, send as never, {}, now, buyerA.id)
      const anon = await submitVisitRequest(payload, input, send as never, {}, now)
      expect(mine.ok && anon.ok).toBe(true)
      if (!mine.ok || !anon.ok) return
      const a = await loadBuyerOverview(payload, asSession(buyerA))
      const b = await loadBuyerOverview(payload, asSession(buyerB))
      expect(a.visits.map((v) => v.ref)).toContain(mine.ref)
      expect(a.visits.map((v) => v.ref)).not.toContain(anon.ref)
      expect(b.visits.map((v) => v.ref)).not.toContain(mine.ref)
      expect(b.visits.map((v) => v.ref)).not.toContain(anon.ref)
    })

    it('the session helper reads a real sign-in token and treats anything else as signed out', async () => {
      const { sessionUser } = await import('../../src/lib/session')
      const token = (
        await payload.login({ collection: 'users', data: { email: 'a@test.dev', password: 'Test-pass-12345' } })
      ).token as string
      const me = await sessionUser(payload, new Headers({ authorization: `JWT ${token}` }))
      expect(me?.email).toBe('a@test.dev')
      expect(me?.role).toBe('buyer')
      expect(await sessionUser(payload, new Headers())).toBeNull()
      expect(await sessionUser(payload, new Headers({ authorization: 'JWT not-a-real-token' }))).toBeNull()
      expect(await sessionUser(payload, new Headers({ authorization: `JWT ${token.slice(0, -4)}abcd` }))).toBeNull()
    })

    it('five wrong passwords lock the account, and then even the right password is refused', async () => {
      await user('lock@test.dev', { role: 'buyer' })
      const login = (password: string) =>
        payload.login({ collection: 'users', data: { email: 'lock@test.dev', password } })
      for (let i = 0; i < 5; i++) await expect(login('wrong-password')).rejects.toThrow()
      await expect(login('Test-pass-12345')).rejects.toThrow(/locked/i)
      // Other accounts are not affected.
      await expect(
        payload.login({ collection: 'users', data: { email: 'b@test.dev', password: 'Test-pass-12345' } }),
      ).resolves.toBeTruthy()
    })
  })

  describe('shared rate limit (M9)', () => {
    const { rl } = { rl: () => import('../../src/lib/rate-limit-shared') }
    const rows = async (key: string) =>
      (
        (await payload.db.drizzle.execute(
          `select count, window_start from rate_limits where key = '${key}'` as never,
        )) as unknown as { rows: { count: string; window_start: Date }[] }
      ).rows

    it('counts requests for one key in one window', async () => {
      const { hitShared } = await rl()
      const t = Date.UTC(2030, 0, 1, 12, 0, 0)
      expect(await hitShared(payload, 'k-count', 60_000, t)).toBe(1)
      expect(await hitShared(payload, 'k-count', 60_000, t + 1000)).toBe(2)
      expect(await hitShared(payload, 'k-count', 60_000, t + 59_000)).toBe(3)
    })

    it('starts a new window once the old one has ended, and not before', async () => {
      const { hitShared } = await rl()
      const t = Date.UTC(2030, 0, 1, 12, 0, 0)
      await hitShared(payload, 'k-window', 60_000, t)
      await hitShared(payload, 'k-window', 60_000, t + 59_999)
      expect(await hitShared(payload, 'k-window', 60_000, t + 60_000)).toBe(1)
      expect(await hitShared(payload, 'k-window', 60_000, t + 60_001)).toBe(2)
    })

    it('keeps keys apart', async () => {
      const { hitShared } = await rl()
      const t = Date.UTC(2030, 0, 1, 12, 0, 0)
      await hitShared(payload, 'k-a', 60_000, t)
      await hitShared(payload, 'k-a', 60_000, t)
      expect(await hitShared(payload, 'k-b', 60_000, t)).toBe(1)
    })

    it('never loses a count when many requests arrive at the same moment', async () => {
      const { hitShared } = await rl()
      const t = Date.UTC(2030, 0, 1, 12, 0, 0)
      const counts = await Promise.all(Array.from({ length: 40 }, () => hitShared(payload, 'k-race', 60_000, t)))
      expect([...counts].sort((a, b) => a - b)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1))
      expect((await rows('k-race'))[0].count).toBe('40')
    })

    it('allows exactly the limit across two server instances, each with its own memory', async () => {
      // A fresh copy of the module has an empty per-instance memory, just like a second serverless instance.
      vi.resetModules()
      const instanceA = await rl()
      vi.resetModules()
      const instanceB = await rl()
      const t = Date.UTC(2030, 0, 2, 12, 0, 0)
      const call = (inst: typeof instanceA) => inst.allowShared(payload, `k-two-${t}`, 5, 60_000, t, 0)
      const results = await Promise.all([
        ...Array.from({ length: 4 }, () => call(instanceA)),
        ...Array.from({ length: 4 }, () => call(instanceB)),
      ])
      // Each instance alone saw only 4 requests, under the limit of 5. Together they made 8, and only 5 may pass.
      expect(results.filter(Boolean)).toHaveLength(5)
    })

    it('sweeps counters that ended more than a day ago and keeps recent ones', async () => {
      const { hitShared, sweepShared } = await rl()
      const t = Date.UTC(2030, 0, 3, 12, 0, 0)
      await hitShared(payload, 'k-old', 60_000, t - 2 * 86_400_000)
      await hitShared(payload, 'k-recent', 60_000, t - 3_600_000)
      await sweepShared(payload, t)
      expect(await rows('k-old')).toHaveLength(0)
      expect(await rows('k-recent')).toHaveLength(1)
    })

    it('is not reachable through the API by anyone, including admins', async () => {
      await expect(payload.find({ collection: 'rate-limits' as never, ...as(admin) })).rejects.toThrow()
    })
  })

  describe('password reset and password rule (M9)', () => {
    const lib = () => import('../../src/lib/password-reset')
    const mailbox: { to: string; subject: string; text: string }[] = []
    const send = async (m: { to: string; subject: string; text: string }) => {
      mailbox.push(m)
      return { sent: true }
    }
    const tokenFrom = (text: string) => /#token=([0-9a-f]{40})/.exec(text)?.[1] ?? ''
    const login = (email: string, password: string) => payload.login({ collection: 'users', data: { email, password } })
    const GOOD = 'correct-horse-battery-12'

    it('refuses weak passwords when staff create or change an account', async () => {
      for (const password of ['short1', 'password1234', 'aaaaaaaaaaaaaaaa', 'my-weak-password-2030']) {
        await expect(
          payload.create({
            collection: 'users',
            data: { email: 'weak@test.dev', password, role: 'buyer' } as never,
            overrideAccess: true,
          }),
        ).rejects.toThrow()
      }
      await expect(
        payload.create({
          collection: 'users',
          data: { email: 'weak2@test.dev', password: GOOD, role: 'buyer' } as never,
          overrideAccess: true,
        }),
      ).resolves.toBeTruthy()
      const weak2 = (
        await payload.find({
          collection: 'users',
          where: { email: { equals: 'weak2@test.dev' } },
          overrideAccess: true,
        })
      ).docs[0]
      await expect(
        payload.update({ collection: 'users', id: weak2.id, data: { password: '123' } as never, overrideAccess: true }),
      ).rejects.toThrow()
      // Updating something else, with no password in the request, is not held up by the rule.
      await expect(
        payload.update({ collection: 'users', id: weak2.id, data: { name: 'Weak Two' }, overrideAccess: true }),
      ).resolves.toBeTruthy()
    })

    it('sends one email with a one-time link for a known address, and nothing for an unknown one', async () => {
      const { startReset } = await lib()
      mailbox.length = 0
      await startReset(payload, 'nobody-here@test.dev', { locale: 'en', siteUrl: 'https://example.test', send })
      expect(mailbox).toHaveLength(0)
      await startReset(payload, '  A@Test.dev ', { locale: 'am', siteUrl: 'https://example.test/', send })
      expect(mailbox).toHaveLength(1)
      expect(mailbox[0].to).toBe('a@test.dev')
      expect(mailbox[0].text).toMatch(/^https:\/\/example\.test\/am\/portal\/reset#token=[0-9a-f]{40}$/m)
      // The token is after the #, so it never appears in a query string.
      expect(mailbox[0].text).not.toMatch(/\?token=/)
    })

    it('a mail failure is swallowed, so the caller cannot tell the address exists', async () => {
      const { startReset } = await lib()
      await expect(
        startReset(payload, 'a@test.dev', {
          locale: 'en',
          siteUrl: 'https://example.test',
          send: async () => ({ sent: false, reason: 'down' }),
        }),
      ).resolves.toBeUndefined()
      await expect(
        startReset(payload, 'a@test.dev', {
          locale: 'en',
          siteUrl: 'https://example.test',
          send: async () => {
            throw new Error('boom')
          },
        }),
      ).resolves.toBeUndefined()
    })

    it('sets the new password once, signs out old sessions, clears a lockout, and the link then stops working', async () => {
      const { startReset, finishReset } = await lib()
      const u = await user('reset-me@test.dev', { role: 'buyer' })
      const first = await login('reset-me@test.dev', 'Test-pass-12345')
      expect(first.token).toBeTruthy()
      // Lock the account with five wrong passwords.
      for (let i = 0; i < 5; i++) await login('reset-me@test.dev', 'wrong-wrong-wrong').catch(() => {})
      await expect(login('reset-me@test.dev', 'Test-pass-12345')).rejects.toThrow(/locked/i)

      mailbox.length = 0
      await startReset(payload, 'reset-me@test.dev', { locale: 'en', siteUrl: 'https://example.test', send })
      const token = tokenFrom(mailbox[0].text)
      expect(token).toHaveLength(40)

      expect(await finishReset(payload, token, GOOD)).toEqual({ ok: true })
      // Old password gone, new one works, and the lock is cleared.
      await expect(login('reset-me@test.dev', 'Test-pass-12345')).rejects.toThrow()
      await expect(login('reset-me@test.dev', GOOD)).resolves.toBeTruthy()
      // The earlier session no longer authenticates.
      const auth = await payload.auth({ headers: new Headers({ Authorization: `JWT ${first.token}` }) })
      expect(auth.user).toBeNull()
      // One use only.
      expect(await finishReset(payload, token, 'another-good-pass-34')).toEqual({ ok: false, error: 'invalid' })
      await expect(login('reset-me@test.dev', 'another-good-pass-34')).rejects.toThrow()
      expect(u.id).toBeTruthy()
    })

    it('rejects a weak new password without using up the link, then accepts a good one', async () => {
      const { startReset, finishReset } = await lib()
      await user('weak-reset@test.dev', { role: 'buyer' })
      mailbox.length = 0
      await startReset(payload, 'weak-reset@test.dev', { locale: 'en', siteUrl: 'https://example.test', send })
      const token = tokenFrom(mailbox[0].text)
      expect(await finishReset(payload, token, 'short')).toEqual({ ok: false, error: 'short' })
      expect(await finishReset(payload, token, 'password-password')).toEqual({ ok: false, error: 'common' })
      // The rule that also knows the email address (only the token reveals whose it is).
      expect(await finishReset(payload, token, 'weak-reset-2030-xyz')).toMatchObject({ ok: false })
      expect(await finishReset(payload, token, GOOD)).toEqual({ ok: true })
    })

    it('turns away malformed, made-up and expired tokens', async () => {
      const { startReset, finishReset } = await lib()
      for (const bad of ['', 'x', 'g'.repeat(40), '0'.repeat(40), `${'a'.repeat(39)}`]) {
        expect(await finishReset(payload, bad, GOOD)).toEqual({ ok: false, error: 'invalid' })
      }
      await user('expired@test.dev', { role: 'buyer' })
      mailbox.length = 0
      await startReset(payload, 'expired@test.dev', { locale: 'en', siteUrl: 'https://example.test', send })
      const token = tokenFrom(mailbox[0].text)
      await payload.db.drizzle.execute(
        `update users set reset_password_expiration = now() - interval '1 minute' where email = 'expired@test.dev'` as never,
      )
      expect(await finishReset(payload, token, GOOD)).toEqual({ ok: false, error: 'invalid' })
    })

    it('a new request replaces the earlier link', async () => {
      const { startReset, finishReset } = await lib()
      await user('twice@test.dev', { role: 'buyer' })
      mailbox.length = 0
      await startReset(payload, 'twice@test.dev', { locale: 'en', siteUrl: 'https://example.test', send })
      await startReset(payload, 'twice@test.dev', { locale: 'en', siteUrl: 'https://example.test', send })
      const [one, two] = mailbox.map((m) => tokenFrom(m.text))
      expect(one).not.toBe(two)
      expect(await finishReset(payload, one, GOOD)).toEqual({ ok: false, error: 'invalid' })
      expect(await finishReset(payload, two, GOOD)).toEqual({ ok: true })
    })
  })
})
