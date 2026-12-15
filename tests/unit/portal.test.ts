import { describe, expect, it } from 'vitest'
import { Lots } from '@/collections/Lots'
import { producerLotGuard } from '@/hooks/lot-guard'
import { changedKeys, PRODUCER_LOT_FIELDS, producerEditProblem } from '@/lib/lot-edit'
import { chartGeometry, downsample, niceRange, type Reading, readingsToCsv, summariseReadings } from '@/lib/portal'

const T0 = Date.UTC(2026, 11, 1, 21, 0)
const at = (i: number) => new Date(T0 + i * 1_800_000).toISOString()
const series = (n: number, f: (i: number) => number | null): Reading[] =>
  Array.from({ length: n }, (_, i) => ({ at: at(i), temperatureC: f(i), humidityRH: 60, lat: null, lng: null }))

describe('summariseReadings', () => {
  it('says nothing for an empty list', () => {
    expect(summariseReadings([])).toEqual({
      count: 0,
      first: null,
      last: null,
      temperature: null,
      humidity: null,
      position: null,
    })
  })

  it('gives lowest, highest and latest, skipping values the device did not send', () => {
    const rs = series(5, (i) => [20, null, 31.5, 12.25, 18][i])
    const s = summariseReadings(rs)
    expect(s.count).toBe(5)
    expect(s.temperature).toEqual({ min: 12.25, max: 31.5, latest: 18 })
    expect(s.humidity).toEqual({ min: 60, max: 60, latest: 60 })
    expect(s.first).toBe(at(0))
    expect(s.last).toBe(at(4))
  })

  it('reports the last position that came with a reading, not the last reading', () => {
    const rs: Reading[] = [
      { at: at(0), temperatureC: 20, lat: 11.5, lng: 43.1 },
      { at: at(1), temperatureC: 20, lat: 12.1, lng: 43.9 },
      { at: at(2), temperatureC: 21 },
    ]
    expect(summariseReadings(rs).position).toEqual({ lat: 12.1, lng: 43.9 })
  })
})

describe('readingsToCsv', () => {
  it('has a header, UTC and Addis Ababa time, and empty cells for missing values', () => {
    const csv = readingsToCsv([
      { at: '2026-12-01T21:00:00.000Z', temperatureC: 24.5, humidityRH: 58, lat: 53.55, lng: 9.97 },
      { at: '2026-12-01T21:30:00.000Z', temperatureC: null, humidityRH: 59.123 },
    ])
    expect(csv.split('\n')).toEqual([
      'time_utc,time_eat,temperature_c,humidity_rh_pct,lat,lng',
      '2026-12-01T21:00:00.000Z,2026-12-02 00:00,24.50,58.00,53.55000,9.97000',
      '2026-12-01T21:30:00.000Z,2026-12-02 00:30,,59.12,,',
      '',
    ])
  })
})

describe('niceRange', () => {
  it('uses round steps that fit the data, not a 0 to 40 axis for 11 to 33 °C', () => {
    expect(niceRange(11, 33.3)).toEqual({ lo: 5, hi: 35, step: 5 })
  })
  it('never collapses when every value is the same', () => {
    const r = niceRange(24, 24)
    expect(r.hi).toBeGreaterThan(r.lo)
  })
})

describe('downsample', () => {
  const pts = Array.from({ length: 4320 }, (_, i) => ({ t: i, v: 20 + Math.sin(i / 50) }))

  it('leaves a short series alone', () => {
    const few = pts.slice(0, 100)
    expect(downsample(few, 300)).toBe(few)
  })

  it('keeps the series small but never drops the highest or lowest value', () => {
    const spiky = pts.map((p, i) => (i === 2917 ? { ...p, v: 41 } : i === 1203 ? { ...p, v: -3 } : p))
    const out = downsample(spiky, 300)
    expect(out.length).toBeLessThanOrEqual(600)
    expect(Math.max(...out.map((p) => p.v))).toBe(41)
    expect(Math.min(...out.map((p) => p.v))).toBe(-3)
    expect(out.map((p) => p.t)).toEqual([...out.map((p) => p.t)].sort((a, b) => a - b))
  })
})

describe('chartGeometry', () => {
  it('draws nothing when there is no value', () => {
    expect(
      chartGeometry(
        series(10, () => null),
        'temperatureC',
        600,
        200,
      ),
    ).toMatchObject({ d: '', points: 0 })
  })

  it('stays inside the plot area and starts at the left edge', () => {
    const g = chartGeometry(
      series(200, (i) => 15 + (i % 20)),
      'temperatureC',
      600,
      200,
    )
    expect(g.d.startsWith('M0 ')).toBe(true)
    const nums = [...g.d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])])
    for (const [x, y] of nums) {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(600)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(200)
    }
    expect(g.lo).toBeLessThanOrEqual(15)
    expect(g.hi).toBeGreaterThanOrEqual(34)
  })

  it('places a hot spike at the top of a 90-day series', () => {
    const rs = series(4320, (i) => (i === 3000 ? 39 : 22))
    const g = chartGeometry(rs, 'temperatureC', 600, 200)
    const ys = [...g.d.matchAll(/[ML][\d.]+ ([\d.]+)/g)].map((m) => Number(m[1]))
    expect(Math.min(...ys)).toBeLessThanOrEqual(12) // 39 sits within the top 6% of a 200-high plot
    expect(g.points).toBe(4320)
  })

  it('does not produce NaN for a flat line or a single reading', () => {
    expect(
      chartGeometry(
        series(50, () => 24),
        'temperatureC',
        600,
        200,
      ).d,
    ).not.toContain('NaN')
    expect(
      chartGeometry(
        series(1, () => 24),
        'temperatureC',
        600,
        200,
      ).d,
    ).not.toContain('NaN')
  })
})

describe('what a producer may edit', () => {
  it('is bags and availability, nothing else', () => {
    expect([...PRODUCER_LOT_FIELDS]).toEqual(['bags', 'status'])
    expect(producerEditProblem(['bags'])).toBeNull()
    expect(producerEditProblem(['status', 'bags'])).toBeNull()
  })

  it.each(['pricing', 'published', 'signOffStatus', 'producer', 'exporterOfRecord', 'isTokuma', 'name', 'eudrPolygon'])(
    'refuses %s',
    (field) => {
      expect(producerEditProblem(['bags', field])).toContain(field)
    },
  )

  it('lets a save that changes nothing through, so pressing Save twice is harmless', () => {
    expect(producerEditProblem([])).toBeNull()
  })
})

describe('changedKeys: only real differences count', () => {
  const stored = { lotId: 'A', name: 'x', bags: 10, notes: [], photo: null, score: 86, flavourProfile: { body: 5 } }

  it('ignores fields sent back with their stored value (Payload merges the whole record into the update)', () => {
    expect(changedKeys({ ...stored, createdAt: 'x', updatedAt: 'y', id: 1 }, stored)).toEqual([])
  })

  it('treats missing, null and an empty list as the same', () => {
    expect(changedKeys({ photo: undefined, notes: null }, stored)).toEqual([])
  })

  it('names what really changed', () => {
    expect(changedKeys({ ...stored, bags: 7, score: 99, flavourProfile: { body: 6 } }, stored).sort()).toEqual([
      'bags',
      'flavourProfile',
      'score',
    ])
  })
})

describe('producer lot guard hook', () => {
  const run = (
    user: { role: string } | null,
    data: Record<string, unknown>,
    operation = 'update',
    originalDoc = { bags: 10, status: 'available', pricing: 'on-request' },
  ) => (producerLotGuard as unknown as (a: unknown) => unknown)({ data, operation, originalDoc, req: { user } })

  it('runs before every other lot hook, so it judges the raw input', () => {
    expect((Lots.hooks?.beforeValidate ?? [])[0]).toBe(producerLotGuard)
  })

  it('lets staff and signed-out internal calls (seed, webhook) change anything', () => {
    expect(run({ role: 'admin' }, { pricing: 'set-by-producer', published: true })).toMatchObject({ published: true })
    expect(run(null, { published: true })).toMatchObject({ published: true })
  })

  it('lets a producer change bags and availability, and resend the other fields unchanged', () => {
    expect(run({ role: 'producer' }, { bags: 3, status: 'sold', pricing: 'on-request' })).toMatchObject({ bags: 3 })
  })

  it('refuses a producer who changes anything else, naming the field', () => {
    expect(() => run({ role: 'producer' }, { bags: 3, pricing: 'set-by-producer' })).toThrow(/pricing/)
    expect(() => run({ role: 'producer' }, { published: true })).toThrow(/published/)
  })

  it('refuses a producer creating a lot', () => {
    expect(() => run({ role: 'producer' }, { bags: 3 }, 'create')).toThrow(/cannot create/)
  })

  it('does not apply to buyers: their writes are already refused by access rules, the guard stays out of the way', () => {
    expect(run({ role: 'buyer' }, { bags: 3 })).toMatchObject({ bags: 3 })
  })
})
