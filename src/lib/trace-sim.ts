// Simulated Trace IQ voyage. Pure and deterministic: the same port, window and scenario always give the same readings.
// This is demo data. Nothing here is a real shipment, and the UI says so wherever it is shown.

export const SCENARIOS = ['typical', 'clean', 'stress'] as const
export type Scenario = (typeof SCENARIOS)[number]
export const PORTS = ['Hamburg', 'Antwerp', 'Oakland', 'Yokohama'] as const
export type Port = (typeof PORTS)[number]
export const WINDOWS = [30, 60, 90] as const

/** One reading every 30 minutes, for up to 90 days: 4,320 readings. */
export const READINGS_PER_DAY = 48
export const INTERVAL_MS = 30 * 60 * 1000
/** The demo voyage always starts here (Sunday 1 March 2026, 21:00 UTC = Monday 00:00 in Addis Ababa). */
export const DEMO_START_UTC = Date.UTC(2026, 2, 1, 21, 0)

type Pt = readonly [lon: number, lat: number, leg: string]

const INLAND: Pt[] = [
  [38.75, 9.03, 'Addis Ababa to Djibouti, rail and road'],
  [41.86, 9.6, 'Addis Ababa to Djibouti, rail and road'],
  [43.15, 11.6, 'Djibouti'],
]
const EUROPE: Pt[] = [
  [43.15, 11.6, 'Gulf of Aden'],
  [43.4, 12.6, 'Red Sea'],
  [38.5, 20, 'Red Sea'],
  [32.55, 29.95, 'Suez Canal'],
  [32.3, 31.3, 'Mediterranean'],
  [24, 34, 'Mediterranean'],
  [12, 37.2, 'Mediterranean'],
  [-5.6, 36, 'Atlantic'],
  [-9.5, 37, 'Atlantic'],
  [-9.8, 43.5, 'Bay of Biscay'],
  [-5.5, 48.5, 'English Channel'],
  [1.5, 51, 'North Sea'],
]
const ASIA: Pt[] = [
  [43.15, 11.6, 'Gulf of Aden'],
  [50, 12.5, 'Arabian Sea'],
  [65, 10, 'Indian Ocean'],
  [80.5, 5.6, 'Indian Ocean'],
  [95.5, 5.8, 'Strait of Malacca'],
  [103.8, 1.25, 'South China Sea'],
  [110, 8, 'South China Sea'],
  [117, 18, 'South China Sea'],
  [123, 25, 'East China Sea'],
  [132, 31, 'Pacific coast'],
]
export const SEA: Record<Port, Pt[]> = {
  Hamburg: [...EUROPE, [6, 53.8, 'North Sea'], [8.3, 54, 'Elbe'], [9.97, 53.55, 'Hamburg']],
  Antwerp: [...EUROPE, [3.4, 51.5, 'Scheldt'], [4.4, 51.25, 'Antwerp']],
  Yokohama: [...ASIA, [139.65, 35.45, 'Yokohama']],
  Oakland: [
    ...ASIA,
    [142, 36, 'North Pacific'],
    [180, 42, 'North Pacific'],
    [210, 42, 'North Pacific'],
    [232, 38.5, 'North Pacific'],
    [237.7, 37.8, 'Oakland'],
  ],
}
export const INLAND_ROUTE = INLAND

type ScenarioSpec = {
  dwell: [number, number]
  events: { day: number; len: number; dT: number }[]
  rh: { frac: number; len: number; dH: number }[]
  walk: number
}
const SPEC: Record<Scenario, ScenarioSpec> = {
  typical: {
    dwell: [26.6, 3.0],
    events: [{ day: 2.5, len: 7, dT: 3.4 }],
    rh: [{ frac: 0.55, len: 12, dH: 12 }],
    walk: 0.22,
  },
  clean: { dwell: [25.4, 2.6], events: [], rh: [], walk: 0.16 },
  stress: {
    dwell: [30.4, 3.8],
    events: [],
    rh: [
      { frac: 0.2, len: 16, dH: 13 },
      { frac: 0.45, len: 12, dH: 12 },
      { frac: 0.78, len: 20, dH: 14 },
    ],
    walk: 0.3,
  },
}

// mulberry32: a tiny seeded generator, so the same inputs always give the same voyage.
function rng(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function along(poly: Pt[], f: number): Pt {
  const d = [0]
  for (let i = 1; i < poly.length; i++)
    d.push(d[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]))
  const t = f * d[d.length - 1]
  let i = 1
  while (i < poly.length - 1 && d[i] < t) i++
  const g = (t - d[i - 1]) / (d[i] - d[i - 1] || 1)
  return [
    poly[i - 1][0] + (poly[i][0] - poly[i - 1][0]) * g,
    poly[i - 1][1] + (poly[i][1] - poly[i - 1][1]) * g,
    poly[i - 1][2],
  ]
}

export type Voyage = {
  port: Port
  days: number
  scenario: Scenario
  N: number
  T: Float32Array
  H: Float32Array
  lon: Float32Array
  lat: Float32Array
  leg: string[]
  /** Reading index where the Djibouti dwell starts, and where the sea leg starts and ends. */
  d1: number
  d2: number
  d3: number
}

export function simulate(port: Port, days: number, scenario: Scenario): Voyage {
  const S = SPEC[scenario]
  const sea = SEA[port]
  const dest = sea[sea.length - 1]
  const N = days * READINGS_PER_DAY
  const r = rng(hash(`${port}${days}${scenario}`))
  const d1 = Math.round(2.5 * READINGS_PER_DAY)
  const d2 = d1 + 5 * READINGS_PER_DAY
  const d3 = N - 3 * READINGS_PER_DAY
  const T = new Float32Array(N)
  const H = new Float32Array(N)
  const lon = new Float32Array(N)
  const lat = new Float32Array(N)
  const leg: string[] = new Array(N)
  let wT = 0
  let wH = 0
  for (let i = 0; i < N; i++) {
    const hr = (i % READINGS_PER_DAY) / 2
    const di = Math.sin(((hr - 9) / 24) * Math.PI * 2)
    let p: Pt
    let base: number
    let rh: number
    if (i < d1) {
      p = along(INLAND, i / d1)
      base = 20.5 + 4.5 * di
      rh = 56 - 7 * di
    } else if (i < d2) {
      p = [INLAND[2][0], INLAND[2][1], 'Djibouti port dwell']
      base = S.dwell[0] + S.dwell[1] * di
      rh = 60 - 8 * di
    } else if (i < d3) {
      p = along(sea, (i - d2) / (d3 - d2))
      base = 27.2 - 0.32 * Math.max(0, Math.abs(p[1]) - 12) + 1.1 * di
      rh = 62
    } else {
      p = [dest[0], dest[1], `${port} terminal dwell`]
      base = 27.2 - 0.32 * Math.max(0, Math.abs(dest[1]) - 12) + 2.4 * di
      rh = 60 - 6 * di
    }
    wT = (wT + (r() - 0.5) * S.walk) * 0.985
    wH = (wH + (r() - 0.5) * 0.8) * 0.97
    let eT = 0
    let eH = 0
    for (const e of S.events) {
      const s = d1 + Math.round(e.day * READINGS_PER_DAY) + 26
      if (i >= s && i < s + e.len * 2) eT += e.dT * Math.sin(((i - s) / (e.len * 2)) * Math.PI)
    }
    for (const e of S.rh) {
      const s = d2 + Math.round(e.frac * (d3 - d2))
      if (i >= s && i < s + e.len * 2) eH += e.dH * Math.sin(((i - s) / (e.len * 2)) * Math.PI) ** 0.5
    }
    T[i] = base + wT + eT + (r() - 0.5) * 0.35
    H[i] = Math.max(25, Math.min(96, rh + wH + eH + (r() - 0.5) * 1.1))
    lon[i] = p[0]
    lat[i] = p[1]
    leg[i] = p[2]
  }
  return { port, days, scenario, N, T, H, lon, lat, leg, d1, d2, d3 }
}

export type Breach = {
  kind: 'temperature' | 'humidity'
  /** First and last reading index of the run, inclusive. */
  start: number
  end: number
  peak: number
  leg: string
}

/** Runs of consecutive readings above a limit. Temperature wins when both are over at the same reading. */
export function findBreaches(v: Voyage, limitT: number, limitH: number): Breach[] {
  const out: Breach[] = []
  let cur: Breach | null = null
  for (let i = 0; i < v.N; i++) {
    const bT = v.T[i] > limitT
    const bH = v.H[i] > limitH
    const kind = bT ? 'temperature' : bH ? 'humidity' : null
    if (kind && (!cur || cur.kind !== kind)) {
      if (cur) out.push(cur)
      cur = { kind, start: i, end: i, peak: bT ? v.T[i] : v.H[i], leg: v.leg[i] }
    } else if (kind && cur) {
      cur.end = i
      cur.peak = Math.max(cur.peak, bT ? v.T[i] : v.H[i])
    } else if (!kind && cur) {
      out.push(cur)
      cur = null
    }
  }
  if (cur) out.push(cur)
  return out
}

export const isBreach = (v: Voyage, i: number, limitT: number, limitH: number) => v.T[i] > limitT || v.H[i] > limitH

export type DaySummary = {
  day: number
  start: number
  leg: string
  minT: number
  maxT: number
  maxH: number
  breachReadings: number
}

export function dailySummary(v: Voyage, limitT: number, limitH: number): DaySummary[] {
  const rows: DaySummary[] = []
  for (let d = 0; d < v.days; d++) {
    const a = d * READINGS_PER_DAY
    let minT = 99
    let maxT = -99
    let maxH = 0
    let b = 0
    for (let i = a; i < a + READINGS_PER_DAY; i++) {
      minT = Math.min(minT, v.T[i])
      maxT = Math.max(maxT, v.T[i])
      maxH = Math.max(maxH, v.H[i])
      if (isBreach(v, i, limitT, limitH)) b++
    }
    rows.push({ day: d + 1, start: a, leg: v.leg[a + 24], minT, maxT, maxH, breachReadings: b })
  }
  return rows
}

export const readingTime = (i: number) => DEMO_START_UTC + i * INTERVAL_MS

/** Wraps a longitude into -180..180 (the Oakland route runs past 180 east). */
export const wrapLon = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180

/** Addis Ababa wall-clock time as "YYYY-MM-DD HH:MM". Addis Ababa is UTC+3 all year. */
export function eatStamp(ms: number) {
  const d = new Date(ms + 3 * 3_600_000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`
}

const csvCell = (s: string) => `"${s.replace(/"/g, '""')}"`

export function toCsv(v: Voyage, limitT: number, limitH: number): string {
  const rows = ['reading,time_eat,leg,lat,lon,temp_c,rh_pct,breach']
  for (let i = 0; i < v.N; i++) {
    rows.push(
      [
        i + 1,
        eatStamp(readingTime(i)),
        csvCell(v.leg[i]),
        v.lat[i].toFixed(3),
        wrapLon(v.lon[i]).toFixed(3),
        v.T[i].toFixed(2),
        v.H[i].toFixed(2),
        isBreach(v, i, limitT, limitH) ? 1 : 0,
      ].join(','),
    )
  }
  return `${rows.join('\n')}\n`
}
