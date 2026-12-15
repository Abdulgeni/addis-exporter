import { describe, expect, it } from 'vitest'
import {
  checkVisitDates,
  eatDayOf,
  eatInstant,
  eatToday,
  formatEat,
  formatInZone,
  isKnownZone,
  isRealDay,
  MAX_WINDOW_DAYS,
} from '@/lib/visit'

// Fixed "now": 2026-12-15 20:30 UTC is already 23:30 on the 15th in Addis Ababa; 21:30 UTC is 00:30 on the 16th.
const LATE = new Date('2026-12-15T20:30:00Z')
const PAST_MIDNIGHT = new Date('2026-12-15T21:30:00Z')

describe('visit dates', () => {
  it('knows real days from impossible ones', () => {
    expect(isRealDay('2026-12-15')).toBe(true)
    expect(isRealDay('2028-02-29')).toBe(true)
    expect(isRealDay('2026-02-29')).toBe(false)
    expect(isRealDay('2026-13-01')).toBe(false)
    expect(isRealDay('15/12/2026')).toBe(false)
    expect(isRealDay("2026-12-15'; drop")).toBe(false)
  })

  it('today means today in Addis Ababa, not in UTC', () => {
    expect(eatToday(LATE)).toBe('2026-12-15')
    expect(eatToday(PAST_MIDNIGHT)).toBe('2026-12-16')
  })

  it('accepts today and a short window', () => {
    expect(checkVisitDates('2026-12-15', '2026-12-15', LATE)).toBeNull()
    expect(checkVisitDates('2026-12-20', '2026-12-24', LATE)).toBeNull()
  })

  it('rejects the past, a reversed window, a long window, a far date and bad text', () => {
    expect(checkVisitDates('2026-12-14', '2026-12-20', LATE)).toBe('past')
    expect(checkVisitDates('2026-12-15', '2026-12-16', PAST_MIDNIGHT)).toBe('past')
    expect(checkVisitDates('2026-12-20', '2026-12-19', LATE)).toBe('order')
    expect(checkVisitDates('2026-12-20', '2027-02-10', LATE)).toBe('window')
    expect(checkVisitDates('2028-01-01', '2028-01-02', LATE)).toBe('far')
    expect(checkVisitDates('soon', '2026-12-20', LATE)).toBe('format')
    expect(MAX_WINDOW_DAYS).toBe(31)
    expect(checkVisitDates('2026-12-20', '2027-01-20', LATE)).toBeNull()
  })
})

describe('Addis Ababa time', () => {
  it('09:00 EAT is 06:00 UTC', () => {
    expect(eatInstant('2026-12-20', 9).toISOString()).toBe('2026-12-20T06:00:00.000Z')
    expect(eatInstant('2026-12-20', 2).toISOString()).toBe('2026-12-19T23:00:00.000Z')
  })

  it('finds the EAT day whatever time the date was stored at', () => {
    expect(eatDayOf('2026-12-20T12:00:00.000Z')).toBe('2026-12-20')
    expect(eatDayOf('2026-12-20T00:00:00.000Z')).toBe('2026-12-20')
    expect(eatDayOf('2026-12-19T21:00:00.000Z')).toBe('2026-12-20')
  })

  it('writes an English line for staff and emails', () => {
    expect(formatEat('2026-12-20', 9)).toBe('Sun, 20 Dec 2026, 09:00 EAT')
  })

  it('shows the same moment in another zone, including half-hour zones', () => {
    expect(formatInZone('2026-12-20', 9, 'Asia/Kolkata')).toBe('Sun, 20 Dec 2026, 11:30')
    expect(formatInZone('2026-12-20', 9, 'Europe/Berlin')).toBe('Sun, 20 Dec 2026, 07:00')
    expect(formatInZone('2026-12-20', 23, 'Asia/Tokyo')).toBe('Mon, 21 Dec 2026, 05:00')
  })

  it('an unknown zone gives nothing instead of an error', () => {
    expect(formatInZone('2026-12-20', 9, 'Mars/Olympus')).toBe('')
    expect(isKnownZone('Europe/Berlin')).toBe(true)
    expect(isKnownZone('Mars/Olympus')).toBe(false)
  })
})
