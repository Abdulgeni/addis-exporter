import { describe, expect, it } from 'vitest'
import { ingestReadings } from '@/lib/trace-service'
import {
  dailySummary,
  eatStamp,
  findBreaches,
  isBreach,
  PORTS,
  readingTime,
  SCENARIOS,
  simulate,
  toCsv,
  wrapLon,
} from '@/lib/trace-sim'
import {
  checkSignature,
  firstOutOfRange,
  MAX_CLOCK_SKEW_S,
  MAX_READINGS,
  ReadingSchema,
  sign,
  WebhookSchema,
} from '@/lib/trace-webhook'

describe('simulated voyage', () => {
  it('has a reading every 30 minutes: 4,320 for 90 days', () => {
    const v = simulate('Hamburg', 90, 'typical')
    expect([v.N, v.T.length, v.H.length, v.lat.length, v.leg.length]).toEqual([4320, 4320, 4320, 4320, 4320])
    expect(readingTime(1) - readingTime(0)).toBe(30 * 60_000)
    expect(simulate('Hamburg', 30, 'clean').N).toBe(1440)
  })

  it('is deterministic, and different inputs give different voyages', () => {
    const a = simulate('Antwerp', 60, 'stress')
    const b = simulate('Antwerp', 60, 'stress')
    expect(Array.from(a.T)).toEqual(Array.from(b.T))
    expect(Array.from(simulate('Antwerp', 60, 'clean').T)).not.toEqual(Array.from(a.T))
  })

  it('starts in Addis Ababa and ends at the chosen port', () => {
    for (const port of PORTS) {
      const v = simulate(port, 60, 'typical')
      expect(v.leg[0]).toMatch(/Addis Ababa/)
      expect(v.leg[v.N - 1]).toMatch(new RegExp(port))
      expect(v.lat[0]).toBeCloseTo(9.03, 1)
    }
  })

  it('keeps every value in a believable range', () => {
    for (const port of PORTS)
      for (const s of SCENARIOS) {
        const v = simulate(port, 90, s)
        for (let i = 0; i < v.N; i++) {
          expect(v.T[i]).toBeGreaterThan(5)
          expect(v.T[i]).toBeLessThan(45)
          expect(v.H[i]).toBeGreaterThanOrEqual(25)
          expect(v.H[i]).toBeLessThanOrEqual(96)
          expect(Math.abs(v.lat[i])).toBeLessThanOrEqual(90)
        }
      }
  })

  it('the clean voyage has no breaches at the default limits, the stress test has many, typical a few', () => {
    for (const port of PORTS) {
      expect(findBreaches(simulate(port, 90, 'clean'), 30, 70)).toHaveLength(0)
      const typical = findBreaches(simulate(port, 90, 'typical'), 30, 70).length
      const stress = findBreaches(simulate(port, 90, 'stress'), 30, 70).length
      expect(typical).toBeGreaterThan(0)
      expect(stress).toBeGreaterThan(typical)
    }
  })

  it('breach runs are consecutive readings above a limit, with the right peak', () => {
    const v = simulate('Hamburg', 60, 'typical')
    for (const b of findBreaches(v, 30, 70)) {
      const series = b.kind === 'temperature' ? v.T : v.H
      const limit = b.kind === 'temperature' ? 30 : 70
      for (let i = b.start; i <= b.end; i++) expect(series[i]).toBeGreaterThan(limit)
      expect(b.peak).toBeCloseTo(Math.max(...Array.from(series.slice(b.start, b.end + 1))), 3)
      // the reading just before and just after is not a breach of the same kind
      if (b.start > 0) expect(series[b.start - 1] > limit).toBe(false)
      if (b.end < v.N - 1) expect(series[b.end + 1] > limit).toBe(false)
    }
  })

  it('each limit works on its own series: humidity limit only finds humidity runs, temperature limit only temperature runs', () => {
    const v = simulate('Hamburg', 60, 'typical')
    const onlyH = findBreaches(v, 99, 70)
    const onlyT = findBreaches(v, 30, 99)
    expect(onlyH.length).toBeGreaterThan(0)
    expect(onlyH.every((b) => b.kind === 'humidity')).toBe(true)
    expect(onlyT.length).toBeGreaterThan(0)
    expect(onlyT.every((b) => b.kind === 'temperature')).toBe(true)
    expect(onlyH.every((b) => b.peak > 70)).toBe(true)
    expect(onlyT.every((b) => b.peak > 30)).toBe(true)
  })

  it('a stricter limit finds at least as many breached readings, an impossible one finds none', () => {
    const v = simulate('Oakland', 60, 'typical')
    const count = (lt: number, lh: number) =>
      Array.from({ length: v.N }).filter((_, i) => isBreach(v, i, lt, lh)).length
    expect(count(28, 65)).toBeGreaterThanOrEqual(count(30, 70))
    expect(count(99, 99)).toBe(0)
  })

  it('the daily table has one row per day and counts breached readings', () => {
    const v = simulate('Hamburg', 60, 'stress')
    const rows = dailySummary(v, 30, 70)
    expect(rows).toHaveLength(60)
    expect(rows.reduce((n, r) => n + r.breachReadings, 0)).toBe(
      Array.from({ length: v.N }).filter((_, i) => isBreach(v, i, 30, 70)).length,
    )
    for (const r of rows) expect(r.minT).toBeLessThanOrEqual(r.maxT)
  })

  it('times are shown in Addis Ababa time (UTC+3): the voyage starts at midnight on 2 March', () => {
    expect(eatStamp(readingTime(0))).toBe('2026-03-02 00:00')
    expect(eatStamp(readingTime(48))).toBe('2026-03-03 00:00')
  })

  it('longitudes past 180 east wrap round to west', () => {
    expect(wrapLon(237.7)).toBeCloseTo(-122.3, 1)
    expect(wrapLon(-9.5)).toBeCloseTo(-9.5, 5)
    expect(wrapLon(180)).toBe(-180)
  })

  it('CSV has a header, one line per reading, quoted legs, and a breach flag', () => {
    const v = simulate('Hamburg', 30, 'typical')
    const lines = toCsv(v, 30, 70).trimEnd().split('\n')
    expect(lines[0]).toBe('reading,time_eat,leg,lat,lon,temp_c,rh_pct,breach')
    expect(lines).toHaveLength(v.N + 1)
    expect(lines[1]).toMatch(/^1,2026-03-02 00:00,"Addis Ababa to Djibouti, rail and road",9\.030,38\.750,/)
    const flagged = lines.slice(1).filter((l) => l.endsWith(',1')).length
    expect(flagged).toBe(Array.from({ length: v.N }).filter((_, i) => isBreach(v, i, 30, 70)).length)
  })
})

describe('Trace IQ webhook signature', () => {
  const secret = 'test-secret-0123456789'
  const body = JSON.stringify({ deviceId: 'TQ-1', readings: [{ at: '2026-03-02T00:00:00Z', temperatureC: 21 }] })
  const now = Date.parse('2026-12-15T12:00:00Z')
  const ts = String(Math.floor(now / 1000))

  it('accepts a correct signature', () => {
    expect(checkSignature(secret, ts, sign(secret, ts, body), body, now)).toEqual({ ok: true })
  })

  it('refuses a wrong secret, a changed body, a changed timestamp, and a malformed or missing signature', () => {
    const good = sign(secret, ts, body)
    expect(checkSignature('other-secret', ts, good, body, now)).toEqual({ ok: false, reason: 'mismatch' })
    expect(checkSignature(secret, ts, good, `${body} `, now)).toEqual({ ok: false, reason: 'mismatch' })
    expect(checkSignature(secret, String(Number(ts) + 1), good, body, now)).toEqual({ ok: false, reason: 'mismatch' })
    expect(checkSignature(secret, ts, good.slice(0, -2), body, now)).toEqual({ ok: false, reason: 'mismatch' })
    expect(checkSignature(secret, ts, good.toUpperCase(), body, now)).toEqual({ ok: false, reason: 'mismatch' })
    expect(checkSignature(secret, ts, '', body, now)).toEqual({ ok: false, reason: 'missing' })
    expect(checkSignature(secret, null, good, body, now)).toEqual({ ok: false, reason: 'missing' })
    expect(checkSignature(secret, 'abc', good, body, now)).toEqual({ ok: false, reason: 'mismatch' })
  })

  it('refuses a correctly signed request that is too old or too far ahead (replay)', () => {
    const old = String(Number(ts) - MAX_CLOCK_SKEW_S - 1)
    expect(checkSignature(secret, old, sign(secret, old, body), body, now)).toEqual({ ok: false, reason: 'stale' })
    const edge = String(Number(ts) - MAX_CLOCK_SKEW_S)
    expect(checkSignature(secret, edge, sign(secret, edge, body), body, now)).toEqual({ ok: true })
    const ahead = String(Number(ts) + MAX_CLOCK_SKEW_S + 1)
    expect(checkSignature(secret, ahead, sign(secret, ahead, body), body, now)).toEqual({ ok: false, reason: 'stale' })
  })

  it('a stale request with a wrong signature is reported as a mismatch, not as stale', () => {
    const old = String(Number(ts) - 10_000)
    expect(checkSignature(secret, old, 'sha256=00', body, now)).toEqual({ ok: false, reason: 'mismatch' })
  })
})

describe('Trace IQ webhook payload', () => {
  const ok = {
    deviceId: 'TQ-0001',
    readings: [{ at: '2026-03-02T00:00:00Z', temperatureC: 21.5, humidityRH: 55, lat: 9.03, lng: 38.75 }],
  }

  it('accepts a good payload, with offsets or Z', () => {
    expect(WebhookSchema.safeParse(ok).success).toBe(true)
    expect(
      WebhookSchema.safeParse({ ...ok, readings: [{ at: '2026-03-02T03:00:00+03:00', humidityRH: 50 }] }).success,
    ).toBe(true)
  })

  it.each([
    ['no device id', { ...ok, deviceId: '' }],
    ['device id with odd characters', { ...ok, deviceId: 'TQ 1; DROP' }],
    ['long device id', { ...ok, deviceId: 'x'.repeat(65) }],
    ['no readings', { ...ok, readings: [] }],
    ['too many readings', { ...ok, readings: Array.from({ length: MAX_READINGS + 1 }, () => ok.readings[0]) }],
    ['an extra field', { ...ok, admin: true }],
    ['a date without a zone', { ...ok, readings: [{ at: '2026-03-02T00:00:00', temperatureC: 20 }] }],
    ['a date that is not a date', { ...ok, readings: [{ at: 'yesterday', temperatureC: 20 }] }],
    ['a reading with nothing measured', { ...ok, readings: [{ at: '2026-03-02T00:00:00Z' }] }],
    ['humidity over 100', { ...ok, readings: [{ at: '2026-03-02T00:00:00Z', humidityRH: 101 }] }],
    ['temperature far too hot', { ...ok, readings: [{ at: '2026-03-02T00:00:00Z', temperatureC: 500 }] }],
    ['NaN as a number', { ...ok, readings: [{ at: '2026-03-02T00:00:00Z', temperatureC: Number.NaN }] }],
    ['lat without lng', { ...ok, readings: [{ at: '2026-03-02T00:00:00Z', temperatureC: 20, lat: 9 }] }],
    ['latitude 91', { ...ok, readings: [{ at: '2026-03-02T00:00:00Z', lat: 91, lng: 0 }] }],
    ['a text temperature', { ...ok, readings: [{ at: '2026-03-02T00:00:00Z', temperatureC: '21' }] }],
  ])('refuses %s', (_n, body) => {
    expect(WebhookSchema.safeParse(body).success).toBe(false)
  })

  it('a position alone is a valid reading', () => {
    expect(ReadingSchema.safeParse({ at: '2026-03-02T00:00:00Z', lat: 1, lng: 2 }).success).toBe(true)
  })

  it('finds readings outside the accepted time window', () => {
    const now = Date.parse('2026-12-15T12:00:00Z')
    const r = (at: string) => ({ at, temperatureC: 20 })
    expect(firstOutOfRange([r('2026-12-15T11:00:00Z'), r('2026-12-15T12:05:00Z')], now)).toBe(-1)
    expect(firstOutOfRange([r('2026-12-15T11:00:00Z'), r('2026-12-15T12:11:00Z')], now)).toBe(1)
    expect(firstOutOfRange([r('2026-09-01T00:00:00Z')], now)).toBe(-1)
    expect(firstOutOfRange([r('2026-08-01T00:00:00Z')], now)).toBe(0)
    expect(firstOutOfRange([r('2026-09-01T00:00:00Z'), r('2025-01-01T00:00:00Z')], now)).toBe(1)
  })
})

describe('ingestReadings without a matching device', () => {
  it('reports an unknown device and stores nothing', async () => {
    const calls: string[] = []
    const fake = {
      find: async () => ({ docs: [] }),
      create: async () => calls.push('create'),
    }
    const r = await ingestReadings(fake as never, {
      deviceId: 'nope',
      readings: [{ at: '2026-12-15T11:00:00Z', temperatureC: 20 }],
    })
    expect(r).toEqual({ ok: false, reason: 'unknown-device' })
    expect(calls).toEqual([])
  })
})
