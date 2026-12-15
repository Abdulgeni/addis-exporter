import { describe, expect, it } from 'vitest'
import { toPublicLot } from '../../src/lib/public-lot'
import { composeEmails, oneLine, SampleRequestSchema } from '../../src/lib/sample-request'

const valid = {
  name: 'Anna Keller',
  email: 'anna@example.com',
  country: 'Germany',
  shippingAddress: '1 Test Street, Berlin',
  consent: true,
  lots: ['TKM-AK-N-01', 'ATM-G1-W-01'],
}

describe('sample request schema', () => {
  it('accepts a complete request and fills defaults', () => {
    const r = SampleRequestSchema.parse(valid)
    expect(r.locale).toBe('en')
    expect(r.company).toBe('')
  })
  it('needs consent, an address and a real email', () => {
    expect(SampleRequestSchema.safeParse({ ...valid, consent: false }).success).toBe(false)
    expect(SampleRequestSchema.safeParse({ ...valid, shippingAddress: '' }).success).toBe(false)
    expect(SampleRequestSchema.safeParse({ ...valid, email: 'nope' }).success).toBe(false)
  })
  it('holds one to five distinct, well-formed lots', () => {
    expect(SampleRequestSchema.safeParse({ ...valid, lots: [] }).success).toBe(false)
    expect(SampleRequestSchema.safeParse({ ...valid, lots: ['AB-1-1', 'AB-1-1'] }).success).toBe(false)
    expect(
      SampleRequestSchema.safeParse({ ...valid, lots: ['A-1-1', 'A-1-2', 'A-1-3', 'A-1-4', 'A-1-5', 'A-1-6'] }).success,
    ).toBe(false)
    expect(SampleRequestSchema.safeParse({ ...valid, lots: ['<b>x</b>'] }).success).toBe(false)
  })
  it('limits text sizes', () => {
    expect(SampleRequestSchema.safeParse({ ...valid, message: 'x'.repeat(1501) }).success).toBe(false)
  })
  it('keeps a filled honeypot field, so the route can answer it like a success and store nothing', () => {
    expect(SampleRequestSchema.parse({ ...valid, website: 'http://spam' }).website).toBe('http://spam')
  })
})

describe('emails', () => {
  const lots = [
    toPublicLot({ id: 1, lotId: 'TKM-AK-N-01', name: 'Natural', process: 'Natural', score: 87.25, isTokuma: true }),
    toPublicLot({ id: 2, lotId: 'ATM-G1-W-01', name: 'G1 Washed', process: 'Washed', score: 86, illustrative: false }),
  ]
  const input = SampleRequestSchema.parse(valid)
  it('lists every lot and states that Tokuma lots are priced by the producer', () => {
    const { team } = composeEmails(input, lots, 'SR-12', 'Samples ship by DHL.')
    expect(team.text).toContain('TKM-AK-N-01')
    expect(team.text).toContain('ATM-G1-W-01')
    expect(team.text).toContain('Set by producer · price on request')
    expect(team.text).toContain('[illustrative]')
  })
  it('sends the team reply-to the buyer, and the buyer a copy with the courier note', () => {
    const { team, buyer } = composeEmails(input, lots, 'SR-12', 'Samples ship by DHL.')
    expect(team.replyTo).toBe('anna@example.com')
    expect(buyer.to).toBe('anna@example.com')
    expect(buyer.text).toContain('Samples ship by DHL.')
    expect(buyer.text).toContain('+251 90 334 0405')
  })
  it('never lets a line break into a subject (header injection)', () => {
    const evil = SampleRequestSchema.parse({ ...valid, name: 'Eve\r\nBcc: attacker@example.com', country: 'DE\nX: y' })
    const { team, buyer } = composeEmails(evil, lots, 'SR-1', '')
    for (const s of [team.subject, buyer.subject]) expect(s).not.toMatch(/[\r\n]/)
    expect(oneLine('a b\nc')).toBe('a b c')
  })
})
