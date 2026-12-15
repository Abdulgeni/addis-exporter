import { describe, expect, it } from 'vitest'
import { buildIcs, escapeText, fold, type IcsVisit } from '@/lib/visit-ics'

const base: IcsVisit = {
  id: 12,
  status: 'pending',
  session: 'Cupping session',
  from: '2026-12-20T12:00:00.000Z',
  slot: 9,
  groupSize: 4,
  name: 'Anna Berg',
  updatedAt: '2026-12-15T09:30:00.000Z',
}
const unfold = (s: string) => s.replace(/\r\n /g, '')
const line = (ics: string, key: string) =>
  unfold(ics)
    .split('\r\n')
    .find((l) => l.startsWith(`${key}:`))

describe('visit calendar file', () => {
  it('is a tentative hold at the asked-for time, written in UTC with CRLF line ends', () => {
    const ics = buildIcs(base)
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics).not.toMatch(/[^\r]\n/)
    expect(line(ics, 'STATUS')).toBe('STATUS:TENTATIVE')
    expect(line(ics, 'DTSTART')).toBe('DTSTART:20261220T060000Z')
    expect(line(ics, 'DTEND')).toBe('DTEND:20261220T080000Z')
    expect(line(ics, 'DTSTAMP')).toBe('DTSTAMP:20261215T093000Z')
    expect(line(ics, 'UID')).toBe('UID:visit-12@addisexporter.com')
    expect(line(ics, 'SUMMARY')).toBe('SUMMARY:Addis Exporter: Cupping session (tentative)')
  })

  it('uses the confirmed day once approved, and the stored hour', () => {
    const ics = buildIcs({ ...base, status: 'approved', confirmedDate: '2026-12-22T12:00:00.000Z', slot: 14 })
    expect(line(ics, 'STATUS')).toBe('STATUS:CONFIRMED')
    expect(line(ics, 'DTSTART')).toBe('DTSTART:20261222T110000Z')
    expect(line(ics, 'SEQUENCE')).toBe('SEQUENCE:1')
  })

  it('ignores a leftover confirmed day while the request is still pending', () => {
    const ics = buildIcs({ ...base, confirmedDate: '2026-12-22T12:00:00.000Z' })
    expect(line(ics, 'DTSTART')).toBe('DTSTART:20261220T060000Z')
  })

  it('a decline is CANCELLED with a higher sequence, so calendars replace the earlier hold', () => {
    const pending = buildIcs(base)
    const declined = buildIcs({ ...base, status: 'declined' })
    expect(line(declined, 'STATUS')).toBe('STATUS:CANCELLED')
    expect(line(declined, 'UID')).toBe(line(pending, 'UID'))
    expect(Number(line(declined, 'SEQUENCE')?.split(':')[1])).toBeGreaterThan(
      Number(line(pending, 'SEQUENCE')?.split(':')[1]),
    )
  })

  it('defaults to 09:00 when no hour was given', () => {
    expect(line(buildIcs({ ...base, slot: null }), 'DTSTART')).toBe('DTSTART:20261220T060000Z')
  })

  it('cannot be broken by a hostile name or note: no extra properties, no raw line breaks', () => {
    const ics = buildIcs({
      ...base,
      name: 'Eve\r\nATTENDEE:mailto:evil@example.com',
      staffNote: 'Line one\nBEGIN:VEVENT; x, y',
    })
    const lines = unfold(ics).split('\r\n')
    expect(lines.filter((l) => l.startsWith('ATTENDEE'))).toHaveLength(0)
    expect(lines.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(1)
    expect(line(ics, 'DESCRIPTION')).toContain('Eve\\nATTENDEE')
  })

  it('folds long lines at 75 bytes and never splits an Ethiopic character', () => {
    const name = 'አበበ ቢቂላ '.repeat(12)
    const ics = buildIcs({ ...base, name })
    for (const l of ics.split('\r\n')) expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75)
    expect(line(ics, 'DESCRIPTION')).toContain(name.trim().replace(/,/g, '\\,'))
    expect(unfold(ics)).not.toContain('�')
  })
})

describe('calendar text helpers', () => {
  it('escapes the characters that have a meaning', () => {
    const B = String.fromCharCode(92) // one backslash
    expect(escapeText(`a,b;c${B}d\ne`)).toBe(`a${B},b${B};c${B}${B}d${B}ne`)
    expect(escapeText('x\u0007y')).toBe('xy')
  })
  it('leaves a short line alone and folds a long one', () => {
    expect(fold('SHORT:line')).toBe('SHORT:line')
    expect(fold(`X:${'a'.repeat(200)}`).split('\r\n ').length).toBe(3)
  })
})
