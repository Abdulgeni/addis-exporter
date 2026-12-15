// Pure rules for buyer visits: sessions, preferred hours, dates, and Addis Ababa time (EAT).
// EAT is UTC+3 all year (Ethiopia has no daylight saving), so conversions need no timezone database for EAT itself.

export const EAT_OFFSET_HOURS = 3
export const VISIT_SESSIONS = ['cupping', 'origin', 'other'] as const
export type VisitSession = (typeof VISIT_SESSIONS)[number]

/** What staff see in the admin. The guest-facing names live in messages/*.json. */
export const SESSION_LABEL_EN: Record<VisitSession, string> = {
  cupping: 'Cupping session',
  origin: 'Origin trip',
  other: 'Other visit (see notes)',
}

/** Start hours a guest may ask for, in EAT. A preference only: staff confirm the real time. */
export const VISIT_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16] as const
/** How long a calendar hold lasts. [PLACEHOLDER — client to confirm the usual visit length] */
export const VISIT_DEFAULT_HOURS = 2
export const MAX_WINDOW_DAYS = 31
export const MAX_AHEAD_DAYS = 365
export const MAX_GROUP = 50

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

/** True for a real calendar day written YYYY-MM-DD (rejects 2026-02-30). */
export function isRealDay(s: string): boolean {
  if (!DAY_RE.test(s)) return false
  const [y, m, d] = s.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

const dayNumber = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / DAY_MS
}

/** Today's calendar day in Addis Ababa. */
export const eatToday = (now: Date = new Date()): string =>
  new Date(now.getTime() + EAT_OFFSET_HOURS * HOUR_MS).toISOString().slice(0, 10)

/** The Addis Ababa calendar day of a stored date, whatever time of day it was stored at. */
export const eatDayOf = (value: string | Date): string =>
  new Date(new Date(value).getTime() + EAT_OFFSET_HOURS * HOUR_MS).toISOString().slice(0, 10)

/** The exact moment a given EAT day and hour starts. */
export function eatInstant(day: string, hour: number): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d, hour - EAT_OFFSET_HOURS))
}

export type DateProblem = 'format' | 'past' | 'order' | 'window' | 'far'

/** Checks the guest's date window against today in Addis Ababa. Returns the first problem, or null. */
export function checkVisitDates(from: string, to: string, now: Date = new Date()): DateProblem | null {
  if (!isRealDay(from) || !isRealDay(to)) return 'format'
  const today = dayNumber(eatToday(now))
  const a = dayNumber(from)
  const b = dayNumber(to)
  if (a < today) return 'past'
  if (b < a) return 'order'
  if (b - a > MAX_WINDOW_DAYS) return 'window'
  if (a - today > MAX_AHEAD_DAYS) return 'far'
  return null
}

const fmt = (instant: Date, timeZone: string, locale = 'en') => {
  const date = new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(instant)
  const time = new Intl.DateTimeFormat(locale, { timeZone, hour: '2-digit', minute: '2-digit', hour12: false }).format(
    instant,
  )
  return { date, time }
}

/** "Sat, 20 Dec 2026, 09:00 EAT" for an EAT day and hour. English, for emails and the admin. */
export function formatEat(day: string, hour: number): string {
  const { date, time } = fmt(eatInstant(day, hour), 'Africa/Addis_Ababa', 'en-GB')
  return `${date}, ${time} EAT`
}

/** The same moment in the guest's own zone. Returns '' for a zone the browser does not know. */
export function formatInZone(day: string, hour: number, timeZone: string, locale = 'en-GB'): string {
  try {
    const { date, time } = fmt(eatInstant(day, hour), timeZone, locale)
    return `${date}, ${time}`
  } catch {
    return ''
  }
}

/** True when a string is a zone name this runtime understands. */
export function isKnownZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

export const slotLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`
