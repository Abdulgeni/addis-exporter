import { describe, expect, it } from 'vitest'
import { sendMail } from '@/lib/mail'
import { composeDecisionEmail, composeVisitEmails, type VisitForMail, VisitRequestSchema } from '@/lib/visit-request'

const good = {
  session: 'cupping',
  from: '2026-12-20',
  to: '2026-12-22',
  slot: 9,
  groupSize: 4,
  name: 'Anna Berg',
  email: 'anna@example.com',
  notes: 'Two roasters from Hamburg.',
  consent: true,
  locale: 'en',
  timeZone: 'Europe/Berlin',
}

describe('visit request schema', () => {
  it('accepts a good request and fills the defaults', () => {
    const r = VisitRequestSchema.safeParse({ ...good, notes: undefined, timeZone: undefined })
    expect(r.success).toBe(true)
    if (r.success) {
      expect(r.data.notes).toBe('')
      expect(r.data.website).toBe('')
      expect(r.data.timeZone).toBe('')
    }
  })

  it.each([
    ['no consent', { consent: false }],
    ['unknown session', { session: 'spa-day' }],
    ['hour outside the list', { slot: 3 }],
    ['fractional hour', { slot: 9.5 }],
    ['no guests', { groupSize: 0 }],
    ['crowd', { groupSize: 51 }],
    ['bad email', { email: 'anna@' }],
    ['one-letter name', { name: 'A' }],
    ['impossible date', { from: '2026-02-30' }],
    ['text instead of a date', { to: 'next week' }],
    ['unknown language', { locale: 'fr' }],
    ['huge notes', { notes: 'x'.repeat(1501) }],
  ])('rejects %s', (_label, change) => {
    expect(VisitRequestSchema.safeParse({ ...good, ...change }).success).toBe(false)
  })

  it('drops an unknown time zone instead of failing the request', () => {
    const r = VisitRequestSchema.safeParse({ ...good, timeZone: 'Mars/Olympus' })
    expect(r.success && r.data.timeZone).toBe('')
  })

  it('strips fields it does not know, so nobody can set the status or the token', () => {
    const r = VisitRequestSchema.safeParse({ ...good, status: 'approved', icsToken: 'x', confirmedDate: '2026-12-21' })
    expect(r.success).toBe(true)
    if (r.success) expect(Object.keys(r.data)).not.toEqual(expect.arrayContaining(['status', 'icsToken']))
  })
})

const stored: VisitForMail = {
  id: 12,
  session: 'Cupping session',
  from: '2026-12-20T12:00:00.000Z',
  to: '2026-12-22T12:00:00.000Z',
  slot: 9,
  groupSize: 4,
  name: 'Anna Berg',
  email: 'anna@example.com',
  notes: 'Two roasters.',
  timeZone: 'Asia/Kolkata',
  confirmedDate: '2026-12-21T12:00:00.000Z',
  staffNote: 'Please bring ID.',
}

describe('visit emails', () => {
  it('the team email carries everything staff need and how to answer', () => {
    const { team } = composeVisitEmails(stored, 'https://x/ics')
    expect(team.subject).toBe('Visit request VR-12: Anna Berg, 4 guests')
    expect(team.replyTo).toBe('anna@example.com')
    expect(team.text).toContain('Dates asked for: 2026-12-20 to 2026-12-22')
    expect(team.text).toContain('Preferred start: 09:00 EAT')
    expect(team.text).toContain("Guest's time zone: Asia/Kolkata")
    expect(team.text).toContain('Status to Approved')
  })

  it('the guest email says it is a request, shows their own time, and links the tentative hold', () => {
    const { buyer } = composeVisitEmails(stored, 'https://x/ics?t=1')
    expect(buyer.text).toContain('This is a request, not a booking')
    expect(buyer.text).toContain('Your time (Asia/Kolkata): Sun, 20 Dec 2026, 11:30')
    expect(buyer.text).toContain('https://x/ics?t=1')
    expect(buyer.text).not.toMatch(/\n\n\n/)
  })

  it('a header-injection attempt in the name cannot add a header line', () => {
    const { team, buyer } = composeVisitEmails({ ...stored, name: 'Eve\r\nBcc: evil@example.com' }, 'u')
    expect(team.subject).not.toMatch(/[\r\n]/)
    expect(buyer.subject).not.toMatch(/[\r\n]/)
  })

  it('approval names the confirmed day, attaches the calendar file, and shows staff note', () => {
    const m = composeDecisionEmail(stored, 'approved', 'https://x/ics', 'BEGIN:VCALENDAR\r\n')
    expect(m.subject).toBe('Your visit VR-12 is confirmed: Mon, 21 Dec 2026, 09:00 EAT')
    expect(m.text).toContain('Your time (Asia/Kolkata): Mon, 21 Dec 2026, 11:30')
    expect(m.text).toContain('Note from the team: Please bring ID.')
    expect(m.text).toContain('[PLACEHOLDER')
    expect(m.attachments?.[0].filename).toBe('addis-exporter-visit-VR-12.ics')
    expect(Buffer.from(m.attachments?.[0].content ?? '', 'base64').toString()).toBe('BEGIN:VCALENDAR\r\n')
  })

  it('a decline is polite, offers a new request, and cancels the hold', () => {
    const m = composeDecisionEmail(stored, 'declined', 'u', 'x')
    expect(m.subject).toBe('About your visit request VR-12')
    expect(m.text).toContain('cannot arrange visit VR-12')
    expect(m.text).toContain('cancels the tentative hold')
    expect(m.text).not.toContain('confirmed')
  })
})

describe('mail attachments', () => {
  it('are sent to Resend as base64, and left out when there are none', async () => {
    let body: Record<string, unknown> = {}
    const fake = (async (_u: unknown, init?: RequestInit) => {
      body = JSON.parse(String(init?.body))
      return new Response('{}', { status: 200 })
    }) as typeof fetch
    const env = { RESEND_API_KEY: 'k' }
    await sendMail({ to: 'a@b.c', subject: 's', text: 't' }, env, fake)
    expect(body).not.toHaveProperty('attachments')
    await sendMail(
      { to: 'a@b.c', subject: 's', text: 't', attachments: [{ filename: 'v.ics', content: 'QQ==' }] },
      env,
      fake,
    )
    expect(body.attachments).toEqual([{ filename: 'v.ics', content: 'QQ==' }])
  })
})
