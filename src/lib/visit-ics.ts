import { CONTACT } from './contact'
import { eatDayOf, eatInstant, formatEat, VISIT_DEFAULT_HOURS } from './visit'

// An iCalendar (.ics) file for one visit. The start is written in UTC, so no timezone block is needed and every
// calendar app shows it in the guest's own zone. A pending request is TENTATIVE; approval makes it CONFIRMED;
// a decline sends a CANCELLED copy with a higher SEQUENCE so the calendar replaces the earlier hold.

export type IcsVisit = {
  id: number | string
  status: string
  session: string
  from: string
  slot?: number | null
  confirmedDate?: string | null
  groupSize: number
  name: string
  staffNote?: string | null
  updatedAt: string
}

const STATUS_MAP: Record<string, { status: string; sequence: number; word: string }> = {
  pending: { status: 'TENTATIVE', sequence: 0, word: 'tentative' },
  approved: { status: 'CONFIRMED', sequence: 1, word: 'confirmed' },
  completed: { status: 'CONFIRMED', sequence: 2, word: 'confirmed' },
  declined: { status: 'CANCELLED', sequence: 3, word: 'cancelled' },
}

const isControl = (c: number) => c < 32 || c === 127

/** TEXT values: escape backslash, semicolon, comma and line breaks; drop other control characters. */
export function escapeText(s: string): string {
  let out = ''
  for (const ch of s.replace(/\r\n|\r|\u2028|\u2029/g, '\n')) {
    const c = ch.codePointAt(0) ?? 0
    if (ch === '\n') out += '\\n'
    else if (isControl(c)) continue
    else if (ch === '\\' || ch === ';' || ch === ',') out += `\\${ch}`
    else out += ch
  }
  return out
}

/** Lines longer than 75 bytes continue on the next line after a space. Never splits a multi-byte character. */
export function fold(line: string): string {
  if (Buffer.byteLength(line) <= 75) return line
  const parts: string[] = []
  let cur = ''
  let bytes = 0
  let limit = 75
  for (const ch of line) {
    const n = Buffer.byteLength(ch)
    if (bytes + n > limit) {
      parts.push(cur)
      cur = ''
      bytes = 0
      limit = 74
    }
    cur += ch
    bytes += n
  }
  parts.push(cur)
  return parts.join('\r\n ')
}

const stamp = (d: Date) => `${d.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`

export function buildIcs(v: IcsVisit): string {
  const map = STATUS_MAP[v.status] ?? STATUS_MAP.pending
  const confirmed = (v.status === 'approved' || v.status === 'completed') && v.confirmedDate
  const day = eatDayOf(confirmed ? (v.confirmedDate as string) : v.from)
  const hour = v.slot ?? 9
  const start = eatInstant(day, hour)
  const end = new Date(start.getTime() + VISIT_DEFAULT_HOURS * 3_600_000)
  const ref = `VR-${v.id}`
  const desc = [
    `Addis Exporter visit ${ref}: ${v.session}`,
    `Guest: ${v.name}, group of ${v.groupSize}`,
    `When: ${formatEat(day, hour)} (Addis Ababa time)`,
    confirmed
      ? 'Status: confirmed by the Addis Exporter team.'
      : v.status === 'declined'
        ? 'Status: this visit could not be arranged.'
        : 'Status: tentative. The team has not confirmed this date yet; you will get an email when they do.',
    v.staffNote ? `Note from the team: ${v.staffNote}` : '',
    `Questions: ${CONTACT.email} ${CONTACT.phone}`,
  ].filter(Boolean)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Addis Exporter//Visits//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:visit-${v.id}@addisexporter.com`,
    `DTSTAMP:${stamp(new Date(v.updatedAt))}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SEQUENCE:${map.sequence}`,
    `STATUS:${map.status}`,
    `SUMMARY:${escapeText(`Addis Exporter: ${v.session} (${map.word})`)}`,
    `LOCATION:${escapeText(CONTACT.address)}`,
    `DESCRIPTION:${escapeText(desc.join('\n'))}`,
    'TRANSP:OPAQUE',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return `${lines.map(fold).join('\r\n')}\r\n`
}
