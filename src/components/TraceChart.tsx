'use client'

import { forwardRef, type MutableRefObject, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Breach, Voyage } from '@/lib/trace-sim'

export const COLORS = {
  ink: '#1c150f',
  mute: '#52615c',
  grid: '#d8dedb',
  ok: '#1f7a4d',
  breach: '#b3122e',
  limit: '#8a5d00',
}

const M = { l: 42, r: 12, t: 12, b: 24 }

export type ChartApi = { redrawCursor: () => void }

type Props = {
  voyage: Voyage
  values: Float32Array
  limit: number
  lo: number
  hi: number
  kind: 'temperature' | 'humidity'
  breaches: Breach[]
  indexRef: MutableRefObject<number>
  labels: { day: (d: number) => string; djibouti: string; arrive: string }
  onScrub: (i: number) => void
}

/** A chart on two canvases: the data is drawn once, and only the cursor is redrawn while the reading moves. */
export const TraceChart = forwardRef<ChartApi, Props>(function TraceChart(
  { voyage, values, limit, lo, hi, kind, breaches, indexRef, labels, onScrub },
  ref,
) {
  const box = useRef<HTMLDivElement>(null)
  const base = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const sizeRef = useRef(size)
  sizeRef.current = size

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])

  const geometry = (w: number, h: number) => {
    const iw = w - M.l - M.r
    const ih = h - M.t - M.b
    return {
      iw,
      ih,
      X: (i: number) => M.l + (i / (voyage.N - 1)) * iw,
      Y: (v: number) => M.t + (1 - (v - lo) / (hi - lo)) * ih,
    }
  }

  const prep = (cv: HTMLCanvasElement | null) => {
    const { w, h } = sizeRef.current
    if (!cv || !w || !h) return null
    const dpr = window.devicePixelRatio || 1
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr)
      cv.height = Math.round(h * dpr)
    }
    const c = cv.getContext('2d')
    if (!c) return null
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, w, h)
    return c
  }

  const drawCursor = () => {
    const { w, h } = sizeRef.current
    const c = prep(over.current)
    if (!c) return
    const { Y, X } = geometry(w, h)
    const i = indexRef.current
    const x = X(i)
    const bad = values[i] > limit
    c.strokeStyle = COLORS.ok
    c.lineWidth = 1.5
    c.beginPath()
    c.moveTo(x, M.t)
    c.lineTo(x, h - M.b)
    c.stroke()
    c.fillStyle = bad ? COLORS.breach : COLORS.ok
    c.beginPath()
    c.arc(x, Y(values[i]), 4.5, 0, 7)
    c.fill()
  }
  const cursorRef = useRef(drawCursor)
  cursorRef.current = drawCursor
  useImperativeHandle(ref, () => ({ redrawCursor: () => cursorRef.current() }))

  // The data layer: redrawn only when the voyage, the limit or the size changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: drawCursor and geometry read the latest values through refs
  useEffect(() => {
    const { w, h } = size
    const c = prep(base.current)
    if (!c || !w || !h) return
    const { X, Y, ih } = geometry(w, h)
    const N = voyage.N
    c.font = '12px ui-sans-serif, system-ui, sans-serif'
    c.fillStyle = COLORS.mute
    c.strokeStyle = COLORS.grid
    c.lineWidth = 1
    for (let k = 0; k <= 4; k++) {
      const v = lo + (k * (hi - lo)) / 4
      const y = Y(v)
      c.beginPath()
      c.moveTo(M.l, y)
      c.lineTo(w - M.r, y)
      c.stroke()
      c.textAlign = 'right'
      c.fillText(String(Math.round(v)), M.l - 6, y + 4)
    }
    const step = voyage.days <= 30 ? 5 : 10
    for (let d = 0; d <= voyage.days; d += step) {
      if (w < 520 && d % (step * 2) && d !== voyage.days) continue
      c.textAlign = d === 0 ? 'left' : d === voyage.days ? 'right' : 'center'
      c.fillText(labels.day(d), X(Math.min(N - 1, d * 48)), h - 6)
    }
    for (const [i, text] of [
      [voyage.d1, labels.djibouti],
      [voyage.d3, labels.arrive],
    ] as const) {
      const x = X(i)
      c.strokeStyle = COLORS.grid
      c.setLineDash([2, 3])
      c.beginPath()
      c.moveTo(x, M.t)
      c.lineTo(x, M.t + ih)
      c.stroke()
      c.setLineDash([])
      if (w >= 520) {
        c.textAlign = 'left'
        c.fillStyle = COLORS.mute
        c.fillText(text, x + 4, M.t + 12)
      }
    }
    const g = c.createLinearGradient(0, M.t, 0, M.t + ih)
    g.addColorStop(0, 'rgba(31,122,77,.14)')
    g.addColorStop(1, 'rgba(31,122,77,0)')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(X(0), M.t + ih)
    for (let i = 0; i < N; i += 2) c.lineTo(X(i), Y(values[i]))
    c.lineTo(X(N - 1), M.t + ih)
    c.fill()
    c.strokeStyle = COLORS.limit
    c.lineWidth = 1.5
    c.setLineDash([6, 4])
    c.beginPath()
    c.moveTo(M.l, Y(limit))
    c.lineTo(w - M.r, Y(limit))
    c.stroke()
    c.setLineDash([])
    c.lineWidth = 1.4
    c.strokeStyle = COLORS.ink
    c.beginPath()
    for (let i = 0; i < N; i++) i ? c.lineTo(X(i), Y(values[i])) : c.moveTo(X(i), Y(values[i]))
    c.stroke()
    c.strokeStyle = COLORS.breach
    c.lineWidth = 2.6
    c.beginPath()
    let on = false
    for (let i = 0; i < N; i++) {
      if (values[i] > limit) {
        on ? c.lineTo(X(i), Y(values[i])) : c.moveTo(X(i), Y(values[i]))
        on = true
      } else on = false
    }
    c.stroke()
    c.fillStyle = COLORS.breach
    for (const b of breaches) {
      if (b.kind !== kind) continue
      const x = X(b.start)
      c.beginPath()
      c.moveTo(x - 5, M.t)
      c.lineTo(x + 5, M.t)
      c.lineTo(x, M.t + 7)
      c.fill()
    }
    cursorRef.current()
  }, [size, voyage, values, limit, lo, hi, kind, breaches, labels])

  const scrub = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const f = (e.clientX - r.left - M.l) / (r.width - M.l - M.r)
    onScrub(Math.max(0, Math.min(voyage.N - 1, Math.round(f * (voyage.N - 1)))))
  }

  return (
    <div
      ref={box}
      aria-hidden="true"
      className="relative h-[220px] w-full touch-pan-y select-none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        scrub(e)
      }}
      onPointerMove={(e) => {
        if (e.buttons) scrub(e)
      }}
    >
      <canvas ref={base} className="absolute inset-0 size-full" />
      <canvas ref={over} className="absolute inset-0 size-full" />
    </div>
  )
})
