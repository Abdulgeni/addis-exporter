import { eatStamp } from '@/lib/trace-sim'

/** One stored device reading as the portal receives it. */
export type Reading = {
  at: string
  temperatureC?: number | null
  humidityRH?: number | null
  lat?: number | null
  lng?: number | null
}

type Range = { min: number; max: number; latest: number }

export type ReadingSummary = {
  count: number
  first: string | null
  last: string | null
  temperature: Range | null
  humidity: Range | null
  position: { lat: number; lng: number } | null
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function rangeOf(values: number[]): Range | null {
  if (values.length === 0) return null
  let min = values[0]
  let max = values[0]
  for (const v of values) {
    if (v < min) min = v
    if (v > max) max = v
  }
  return { min, max, latest: values[values.length - 1] }
}

/** Min, max and latest of what the device measured. Readings must be in time order. */
export function summariseReadings(rs: Reading[]): ReadingSummary {
  let position: ReadingSummary['position'] = null
  for (const r of rs) if (isNum(r.lat) && isNum(r.lng)) position = { lat: r.lat, lng: r.lng }
  return {
    count: rs.length,
    first: rs.length ? rs[0].at : null,
    last: rs.length ? rs[rs.length - 1].at : null,
    temperature: rangeOf(rs.map((r) => r.temperatureC).filter(isNum)),
    humidity: rangeOf(rs.map((r) => r.humidityRH).filter(isNum)),
    position,
  }
}

const cell = (v: number | null | undefined, digits: number) => (isNum(v) ? v.toFixed(digits) : '')

/** The readings as a CSV file: UTC and Addis Ababa time side by side, empty cells where the device sent nothing. */
export function readingsToCsv(rs: Reading[]): string {
  const rows = ['time_utc,time_eat,temperature_c,humidity_rh_pct,lat,lng']
  for (const r of rs) {
    const ms = Date.parse(r.at)
    rows.push(
      [
        new Date(ms).toISOString(),
        eatStamp(ms),
        cell(r.temperatureC, 2),
        cell(r.humidityRH, 2),
        cell(r.lat, 5),
        cell(r.lng, 5),
      ].join(','),
    )
  }
  return `${rows.join('\n')}\n`
}

export type ChartKey = 'temperatureC' | 'humidityRH'

export type ChartGeometry = {
  /** SVG path for the line. Readings without this value are skipped. Empty when there is nothing to draw. */
  d: string
  lo: number
  hi: number
  yTicks: { y: number; label: string }[]
  points: number
}

const r1 = (n: number) => Math.round(n * 10) / 10

/**
 * Keeps at most about `buckets * 2` points while never dropping a peak: each bucket of neighbouring readings keeps
 * its lowest and its highest value, in time order. A hot spike in a 4,000-reading voyage still shows up.
 */
export function downsample<T extends { v: number }>(pts: T[], buckets: number): T[] {
  if (pts.length <= buckets * 2) return pts
  const size = Math.ceil(pts.length / buckets)
  const out: T[] = []
  for (let i = 0; i < pts.length; i += size) {
    const slice = pts.slice(i, i + size)
    let lo = slice[0]
    let hi = slice[0]
    for (const p of slice) {
      if (p.v < lo.v) lo = p
      if (p.v > hi.v) hi = p
    }
    const pair = lo === hi ? [lo] : slice.indexOf(lo) < slice.indexOf(hi) ? [lo, hi] : [hi, lo]
    out.push(...pair)
  }
  return out
}

/** A nice rounded value range for a set of numbers, so the axis does not hug the line. */
export function niceRange(min: number, max: number): { lo: number; hi: number; step: number } {
  const span = Math.max(max - min, 1)
  const raw = span / 5
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag
  const lo = Math.floor((min - span * 0.05) / step) * step
  const hi = Math.ceil((max + span * 0.05) / step) * step
  return { lo, hi, step }
}

/** Where to draw one series of readings inside a `w` by `h` plot area. Time runs left to right, to scale. */
export function chartGeometry(rs: Reading[], key: ChartKey, w: number, h: number, maxBuckets = 300): ChartGeometry {
  const pts = rs
    .map((r) => ({ t: Date.parse(r.at), v: r[key] }))
    .filter((p): p is { t: number; v: number } => Number.isFinite(p.t) && isNum(p.v))
  if (pts.length === 0) return { d: '', lo: 0, hi: 1, yTicks: [], points: 0 }
  const values = pts.map((p) => p.v)
  const { lo, hi, step } = niceRange(Math.min(...values), Math.max(...values))
  const t0 = pts[0].t
  const span = Math.max(pts[pts.length - 1].t - t0, 1)
  const px = (t: number) => r1(((t - t0) / span) * w)
  const py = (v: number) => r1(h - ((v - lo) / (hi - lo)) * h)
  const kept = downsample(pts, maxBuckets)
  const d = kept.map((p, i) => `${i === 0 ? 'M' : 'L'}${px(p.t)} ${py(p.v)}`).join('')
  const yTicks: ChartGeometry['yTicks'] = []
  for (let v = lo; v <= hi + step / 2; v += step) yTicks.push({ y: py(v), label: String(Math.round(v * 100) / 100) })
  return { d, lo, hi, yTicks, points: pts.length }
}
