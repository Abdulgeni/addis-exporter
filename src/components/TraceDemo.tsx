'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Copy } from '@/components/Copy'
import {
  type Breach,
  dailySummary,
  eatStamp,
  findBreaches,
  INLAND_ROUTE,
  PORTS,
  type Port,
  readingTime,
  SCENARIOS,
  type Scenario,
  SEA,
  simulate,
  toCsv,
  WINDOWS,
  wrapLon,
} from '@/lib/trace-sim'
import { type ChartApi, COLORS, TraceChart } from './TraceChart'

const MAP_W = 560
const MAP_H = 440
const PLAY_SECONDS = 24

const panel = 'card-tex rounded-2xl border border-black/10 bg-white p-4 sm:p-5'
const field = 'min-h-11 rounded-lg border border-black/30 bg-white px-3 py-2'
const button = 'min-h-11 rounded-full border border-black/40 bg-white px-5 py-2 font-medium'

function intlLocale(locale: string) {
  try {
    new Intl.DateTimeFormat(locale)
    return locale
  } catch {
    return 'en-GB'
  }
}

export function TraceDemo() {
  const t = useTranslations('traceDemo')
  const locale = intlLocale(useLocale())

  const [port, setPort] = useState<Port>('Hamburg')
  const [days, setDays] = useState<number>(60)
  const [scenario, setScenario] = useState<Scenario>('typical')
  const [limT, setLimT] = useState(30)
  const [limH, setLimH] = useState(70)
  const [playing, setPlaying] = useState(false)
  const [tableOpen, setTableOpen] = useState(false)
  const [csvMsg, setCsvMsg] = useState('')

  const [voyage, setVoyage] = useState(() => simulate('Hamburg', 60, 'typical'))
  useEffect(() => setVoyage(simulate(port, days, scenario)), [port, days, scenario])
  const breaches = useMemo(() => findBreaches(voyage, limT, limH), [voyage, limT, limH])

  // The map is a fixed-size picture: a simple projection of the route's bounding box.
  const map = useMemo(() => {
    const pts = [...INLAND_ROUTE, ...SEA[port]]
    let x0 = 1e9
    let x1 = -1e9
    let y0 = 1e9
    let y1 = -1e9
    for (const [a, b] of pts) {
      x0 = Math.min(x0, a)
      x1 = Math.max(x1, a)
      y0 = Math.min(y0, b)
      y1 = Math.max(y1, b)
    }
    x0 -= 6
    x1 += 6
    y0 -= 5
    y1 += 6
    const k = Math.min((MAP_W - 24) / (x1 - x0), (MAP_H - 24) / (y1 - y0))
    const ox = (MAP_W - (x1 - x0) * k) / 2
    const oy = (MAP_H - (y1 - y0) * k) / 2
    const f = (lon: number, lat: number): [number, number] => [ox + (lon - x0) * k, oy + (y1 - lat) * k]
    const route = [...INLAND_ROUTE, ...SEA[port].slice(1)]
      .map(([a, b]) =>
        f(a, b)
          .map((n) => n.toFixed(1))
          .join(','),
      )
      .join(' ')
    const lines: { x1: number; y1: number; x2: number; y2: number; label?: string }[] = []
    for (let a = Math.ceil(x0 / 10) * 10; a <= x1; a += 10) {
      const [ax, ay] = f(a, y1)
      const [bx, by] = f(a, y0)
      lines.push({ x1: ax, y1: ay, x2: bx, y2: by })
    }
    for (let b = Math.ceil(y0 / 10) * 10; b <= y1; b += 10) {
      const [ax, ay] = f(x0, b)
      const [bx, by] = f(x1, b)
      lines.push({ x1: ax, y1: ay, x2: bx, y2: by, label: b >= 0 ? `${b}°N` : `${-b}°S` })
    }
    const dest = SEA[port][SEA[port].length - 1]
    return {
      f,
      route,
      lines,
      addis: f(INLAND_ROUTE[0][0], INLAND_ROUTE[0][1]),
      djibouti: f(INLAND_ROUTE[2][0], INLAND_ROUTE[2][1]),
      dest: f(dest[0], dest[1]),
    }
  }, [port])

  const fmt = useMemo(
    () => ({
      eat: new Intl.DateTimeFormat(locale, {
        timeZone: 'Africa/Addis_Ababa',
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      local: new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short',
      }),
      day: new Intl.DateTimeFormat(locale, { timeZone: 'Africa/Addis_Ababa', day: '2-digit', month: 'short' }),
    }),
    [locale],
  )

  // ----- the moving part: updated directly in the page, never through React state, so scrubbing stays smooth -----
  const indexRef = useRef(0)
  const posRef = useRef(0)
  const live = useRef({ voyage, limT, limH, map, fmt, t })
  live.current = { voyage, limT, limH, map, fmt, t }
  const el = useRef<Record<string, HTMLElement | SVGElement | null>>({})
  const bind = (k: string) => (n: HTMLElement | SVGElement | null) => {
    el.current[k] = n
  }
  const tempChart = useRef<ChartApi>(null)
  const rhChart = useRef<ChartApi>(null)

  const paint = useCallback((raw: number) => {
    const { voyage: v, limT: lt, limH: lh, map: m, fmt: f, t: tt } = live.current
    const i = Math.max(0, Math.min(v.N - 1, Math.round(raw)))
    indexRef.current = i
    posRef.current = i
    const set = (k: string, text: string) => {
      const n = el.current[k]
      if (n && n.textContent !== text) n.textContent = text
    }
    const ms = readingTime(i)
    const day = Math.floor(i / 48) + 1
    const bT = v.T[i] > lt
    const bH = v.H[i] > lh
    set('temp', `${v.T[i].toFixed(1)} °C`)
    set('rh', `${v.H[i].toFixed(1)} %`)
    set('eat', `${f.eat.format(ms)} EAT`)
    set('local', f.local.format(ms))
    set('leg', v.leg[i])
    const lon = wrapLon(v.lon[i])
    set(
      'pos',
      `${Math.abs(v.lat[i]).toFixed(2)}°${v.lat[i] >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`,
    )
    set('count', tt('reading.count', { n: (i + 1).toLocaleString('en'), total: v.N.toLocaleString('en'), day }))
    set('legLabel', `${tt('map.schematic')} · ${v.leg[i]}`)
    const status = el.current.status
    if (status) {
      status.dataset.state = bT || bH ? 'breach' : 'ok'
      set(
        'status',
        bT
          ? tt('reading.breachTemp', { limit: lt.toFixed(1) })
          : bH
            ? tt('reading.breachRh', { limit: lh })
            : tt('reading.ok'),
      )
    }
    const slider = el.current.slider as HTMLInputElement | null
    if (slider) {
      slider.max = String(v.N - 1)
      slider.value = String(i)
      slider.setAttribute(
        'aria-valuetext',
        `${tt('reading.valueText', { day, temp: v.T[i].toFixed(1), rh: v.H[i].toFixed(0) })}${bT || bH ? `. ${status?.textContent ?? ''}` : ''}`,
      )
    }
    // marker and trail on the map
    const [cx, cy] = m.f(v.lon[i], v.lat[i])
    const bad = bT || bH
    for (const k of ['dot', 'ring']) {
      const n = el.current[k]
      if (n) {
        n.setAttribute('cx', cx.toFixed(1))
        n.setAttribute('cy', cy.toFixed(1))
      }
    }
    const colour = bad ? COLORS.breach : COLORS.ok
    el.current.dot?.setAttribute('fill', colour)
    el.current.ring?.setAttribute('stroke', colour)
    const trail = el.current.trail
    if (trail) {
      const step = Math.max(1, Math.floor(i / 300))
      let pts = ''
      for (let k = 0; k <= i; k += step)
        pts += `${m
          .f(v.lon[k], v.lat[k])
          .map((n) => n.toFixed(1))
          .join(',')} `
      trail.setAttribute('points', `${pts}${cx.toFixed(1)},${cy.toFixed(1)}`)
    }
    tempChart.current?.redrawCursor()
    rhChart.current?.redrawCursor()
  }, [])

  // A new voyage starts at its first breach (or a third of the way along) so the page opens on something to look at.
  useEffect(() => {
    setPlaying(false)
    paint(findBreaches(voyage, live.current.limT, live.current.limH)[0]?.start ?? Math.floor(voyage.N / 3))
  }, [voyage, paint])
  // biome-ignore lint/correctness/useExhaustiveDependencies: a limit change repaints the current reading
  useEffect(() => paint(indexRef.current), [limT, limH, paint])

  useEffect(() => {
    if (!playing) return
    const { voyage: v } = live.current
    if (indexRef.current >= v.N - 1) posRef.current = 0
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // No continuous motion: jump one day every so often.
      const id = setInterval(() => {
        const next = posRef.current + 48
        if (next >= v.N - 1) {
          paint(v.N - 1)
          setPlaying(false)
        } else paint(next)
      }, 700)
      return () => clearInterval(id)
    }
    let raf = 0
    let last = 0
    const step = (now: number) => {
      const dt = last ? (now - last) / 1000 : 0
      last = now
      const next = posRef.current + (dt * v.N) / PLAY_SECONDS
      if (next >= v.N - 1) {
        paint(v.N - 1)
        setPlaying(false)
        return
      }
      const keep = next
      paint(keep)
      posRef.current = keep // paint() rounds; keep the fraction so slow frames still add up
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, paint])

  const scrubTo = useCallback(
    (i: number) => {
      setPlaying(false)
      paint(i)
    },
    [paint],
  )

  const chartLabels = useMemo(
    () => ({ day: (d: number) => t('charts.day', { d }), djibouti: t('charts.djibouti'), arrive: t('charts.arrive') }),
    [t],
  )

  const summary = useMemo(() => (tableOpen ? dailySummary(voyage, limT, limH) : []), [tableOpen, voyage, limT, limH])

  const csvName = `trace-iq-demo-${voyage.port.toLowerCase()}-${voyage.scenario}.csv`
  async function copyCsv() {
    const csv = toCsv(voyage, limT, limH)
    try {
      await navigator.clipboard.writeText(csv)
      setCsvMsg(t('csv.copied', { rows: voyage.N.toLocaleString('en') }))
    } catch {
      setCsvMsg(t('csv.blocked'))
    }
  }
  function downloadCsv() {
    const url = URL.createObjectURL(new Blob([toCsv(voyage, limT, limH)], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = csvName
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
    setCsvMsg(t('csv.downloaded', { rows: voyage.N.toLocaleString('en') }))
  }

  const eventText = (b: Breach) =>
    t(b.kind === 'temperature' ? 'events.temperature' : 'events.humidity', {
      hours: (b.end - b.start + 1) / 2,
      peak: b.peak.toFixed(1),
    })

  return (
    <div className="keep-light grid gap-6 rounded-2xl p-4 sm:p-6" data-trace-demo>
      <p className="inline-block w-fit rounded-full border border-[#8a5d00] px-4 py-1 text-sm font-medium text-[#6b4700]">
        {t('simBadge')}
      </p>
      <p className="max-w-[72ch] text-lg">{t('intro')}</p>

      <section aria-label={t('controls.label')} className={`${panel} grid gap-4`}>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
          <label className="grid gap-1">
            <span className="text-sm font-medium">{t('controls.destination')}</span>
            <select value={port} onChange={(e) => setPort(e.target.value as Port)} className={field}>
              {PORTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1">
            <span className="text-sm font-medium">{t('controls.window')}</span>
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={field}>
              {WINDOWS.map((w) => (
                <option key={w} value={w}>
                  {t('controls.windowOption', { days: w })}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
            <legend className="sr-only">{t('controls.scenario')}</legend>
            {SCENARIOS.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={scenario === s}
                onClick={() => setScenario(s)}
                className={`${button} aria-pressed:border-canopy aria-pressed:bg-canopy aria-pressed:text-mist`}
              >
                {t(`scenarios.${s}`)}
              </button>
            ))}
          </fieldset>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <label className="flex items-center gap-3">
            <span className="text-sm font-medium">{t('controls.tempLimit')}</span>
            <input
              type="range"
              min={24}
              max={36}
              step={0.5}
              value={limT}
              onChange={(e) => setLimT(Number(e.target.value))}
              className="h-11 w-36 accent-[#1c150f]"
            />
            <output className="min-w-[4.5em] tabular-nums">{limT.toFixed(1)} °C</output>
          </label>
          <label className="flex items-center gap-3">
            <span className="text-sm font-medium">{t('controls.rhLimit')}</span>
            <input
              type="range"
              min={60}
              max={85}
              step={1}
              value={limH}
              onChange={(e) => setLimH(Number(e.target.value))}
              className="h-11 w-36 accent-[#1c150f]"
            />
            <output className="min-w-[3.5em] tabular-nums">{limH} %</output>
          </label>
          <button type="button" onClick={copyCsv} className={button}>
            {t('controls.copyCsv')}
          </button>
          <button type="button" onClick={downloadCsv} className={button}>
            {t('controls.downloadCsv')}
          </button>
          <span role="status" className="min-h-6 text-sm text-black/70">
            {csvMsg}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-pressed={playing}
            onClick={() => setPlaying((p) => !p)}
            className={`${button} min-w-24`}
          >
            {playing ? t('controls.pause') : t('controls.play')}
          </button>
          <input
            ref={bind('slider') as React.Ref<HTMLInputElement>}
            type="range"
            min={0}
            defaultValue={0}
            aria-label={t('controls.reading')}
            onChange={(e) => scrubTo(Number(e.target.value))}
            className="h-11 flex-1 accent-[#1f7a4d]"
          />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className={panel} aria-labelledby="tq-map-h">
          <h2 id="tq-map-h" className="flex flex-wrap items-baseline justify-between gap-2 text-xl">
            {t('map.title')}
            <span ref={bind('legLabel') as React.Ref<HTMLSpanElement>} className="text-sm font-normal text-black/70">
              {t('map.schematic')}
            </span>
          </h2>
          <svg
            viewBox={`0 0 ${MAP_W} ${MAP_H}`}
            role="img"
            aria-label={t('map.alt', { port })}
            className="mt-3 h-auto w-full"
          >
            {map.lines.map((l) => (
              <g key={`${l.x1}-${l.y1}-${l.x2}-${l.y2}`}>
                <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={COLORS.grid} />
                {l.label ? (
                  <text x={l.x1 + 4} y={l.y1 + 16} fontSize="16" fill={COLORS.mute}>
                    {l.label}
                  </text>
                ) : null}
              </g>
            ))}
            <polyline points={map.route} fill="none" stroke={COLORS.mute} strokeWidth="2" strokeDasharray="4 5" />
            <polyline
              ref={bind('trail') as React.Ref<SVGPolylineElement>}
              fill="none"
              stroke={COLORS.ok}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {breaches.map((b) => {
              const [x, y] = map.f(voyage.lon[b.start], voyage.lat[b.start])
              return <circle key={`${b.kind}-${b.start}`} cx={x} cy={y} r="4" fill={COLORS.breach} />
            })}
            {(
              [
                [map.addis, t('map.addis'), 'end', 22],
                [map.djibouti, t('map.djibouti'), 'start', -8],
                [map.dest, port, port === 'Oakland' ? 'end' : 'start', -10],
              ] as const
            ).map(([[x, y], text, anchor, dy]) => (
              <g key={text}>
                <circle cx={x} cy={y} r="5" fill="#fff" stroke={COLORS.ink} strokeWidth="2" />
                <text
                  x={x + (anchor === 'end' ? -9 : 9)}
                  y={y + dy}
                  textAnchor={anchor}
                  fontSize="20"
                  fontWeight="600"
                  fill={COLORS.ink}
                  stroke="#fff"
                  strokeWidth="4"
                  paintOrder="stroke"
                >
                  {text}
                </text>
              </g>
            ))}
            <circle
              ref={bind('ring') as React.Ref<SVGCircleElement>}
              r="12"
              fill="none"
              strokeOpacity=".45"
              strokeWidth="2"
            />
            <circle ref={bind('dot') as React.Ref<SVGCircleElement>} r="6" />
          </svg>
        </section>

        <section className={panel} aria-labelledby="tq-reading-h">
          <h2 id="tq-reading-h" className="flex flex-wrap items-baseline justify-between gap-2 text-xl">
            {t('reading.title')}
            <span
              ref={bind('count') as React.Ref<HTMLSpanElement>}
              data-field="count"
              className="text-sm font-normal text-black/70 tabular-nums"
            />
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
            {(
              [
                ['temp', 'reading.temperature', 'text-3xl'],
                ['rh', 'reading.humidity', 'text-3xl'],
                ['eat', 'reading.eat', 'text-base'],
                ['local', 'reading.local', 'text-base'],
                ['leg', 'reading.leg', 'text-base'],
                ['pos', 'reading.position', 'text-base'],
              ] as const
            ).map(([k, label, size]) => (
              <div key={k}>
                <dt className="text-sm text-black/70">{t(label)}</dt>
                <dd
                  ref={bind(k) as React.Ref<HTMLElement>}
                  data-field={k}
                  className={`${size} font-semibold tabular-nums`}
                >
                  {'–'}
                </dd>
              </div>
            ))}
          </dl>
          <p
            ref={bind('status') as React.Ref<HTMLParagraphElement>}
            data-field="status"
            data-state="ok"
            className="mt-4 rounded-lg border px-3 py-2 font-medium data-[state=breach]:border-[#b3122e] data-[state=breach]:text-[#b3122e] data-[state=ok]:border-[#1f7a4d] data-[state=ok]:text-[#17603c]"
          />
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={panel} aria-labelledby="tq-temp-h">
          <h2 id="tq-temp-h" className="flex flex-wrap items-baseline justify-between gap-2 text-xl">
            {t('charts.temperature')}
            <span className="text-sm font-normal text-black/70">
              {t('charts.limit', { limit: `${limT.toFixed(1)} °C` })}
            </span>
          </h2>
          <TraceChart
            ref={tempChart}
            voyage={voyage}
            values={voyage.T}
            limit={limT}
            lo={10}
            hi={38}
            kind="temperature"
            breaches={breaches}
            indexRef={indexRef}
            labels={chartLabels}
            onScrub={scrubTo}
          />
        </section>
        <section className={panel} aria-labelledby="tq-rh-h">
          <h2 id="tq-rh-h" className="flex flex-wrap items-baseline justify-between gap-2 text-xl">
            {t('charts.humidity')}
            <span className="text-sm font-normal text-black/70">{t('charts.limit', { limit: `${limH} %` })}</span>
          </h2>
          <TraceChart
            ref={rhChart}
            voyage={voyage}
            values={voyage.H}
            limit={limH}
            lo={30}
            hi={95}
            kind="humidity"
            breaches={breaches}
            indexRef={indexRef}
            labels={chartLabels}
            onScrub={scrubTo}
          />
        </section>
      </div>

      <section className={panel} aria-labelledby="tq-events-h">
        <h2 id="tq-events-h" className="flex flex-wrap items-baseline justify-between gap-2 text-xl">
          {t('events.title')}
          <span data-field="event-count" className="text-sm font-normal text-black/70">
            {t('events.count', { count: breaches.length })}
          </span>
        </h2>
        <ul className="mt-3 grid gap-2">
          {breaches.length === 0 ? (
            <li>{t('events.none')}</li>
          ) : (
            breaches.map((b) => (
              <li key={`${b.kind}-${b.start}`} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <strong>{eatStamp(readingTime(b.start))} EAT</strong>
                <span>
                  {eventText(b)} · {b.leg}
                </span>
                <button
                  type="button"
                  onClick={() => scrubTo(b.start)}
                  className="min-h-11 rounded-full border border-black/40 px-4 py-1 text-sm"
                >
                  {t('events.jump')}
                </button>
              </li>
            ))
          )}
        </ul>
      </section>

      <details className={panel} onToggle={(e) => setTableOpen((e.currentTarget as HTMLDetailsElement).open)}>
        <summary className="min-h-11 cursor-pointer text-lg font-medium">{t('table.summary')}</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-sm tabular-nums">
            <thead>
              <tr className="border-b border-black/20 text-left">
                <th scope="col" className="px-3 py-2">
                  {t('table.day')}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t('table.date')}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t('table.leg')}
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  {t('table.min')}
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  {t('table.max')}
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  {t('table.maxRh')}
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  {t('table.breaches')}
                </th>
              </tr>
            </thead>
            <tbody>
              {summary.map((r) => (
                <tr key={r.day} className="border-b border-black/10">
                  <td className="px-3 py-1.5">{r.day}</td>
                  <td className="px-3 py-1.5">{fmt.day.format(readingTime(r.start))}</td>
                  <td className="px-3 py-1.5">{r.leg}</td>
                  <td className="px-3 py-1.5 text-right">{r.minT.toFixed(1)}</td>
                  <td className={`px-3 py-1.5 text-right ${r.maxT > limT ? 'font-semibold text-[#b3122e]' : ''}`}>
                    {r.maxT.toFixed(1)}
                  </td>
                  <td className={`px-3 py-1.5 text-right ${r.maxH > limH ? 'font-semibold text-[#b3122e]' : ''}`}>
                    {r.maxH.toFixed(1)}
                  </td>
                  <td className="px-3 py-1.5 text-right">{r.breachReadings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <p className="text-sm text-black/70">
        <Copy>{t('liveNote')}</Copy>
      </p>
    </div>
  )
}
