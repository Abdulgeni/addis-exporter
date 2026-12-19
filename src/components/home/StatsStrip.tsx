'use client'

import { useEffect, useRef, useState } from 'react'
import { Copy } from '@/components/Copy'

export type Stat = { id: string; value: number; label: string; plain?: boolean }

/** Counts up once when scrolled into view. The final number is always in the page text; reduced motion shows it at once. */
function Counter({ value, plain }: { value: number; plain?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(value)
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        const t0 = performance.now()
        const run = (now: number) => {
          const k = Math.min(1, (now - t0) / 1600)
          setShown(Math.round(value * (1 - (1 - k) ** 3)))
          if (k < 1) frame = requestAnimationFrame(run)
        }
        setShown(0)
        frame = requestAnimationFrame(run)
      },
      { threshold: 0.6 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [value])
  const fmt = (n: number) => (plain ? String(n) : n.toLocaleString('en-US'))
  return (
    <span ref={ref}>
      <span aria-hidden="true" className="tabular-nums">
        {fmt(shown)}
      </span>
      <span className="sr-only">{fmt(value)}</span>
    </span>
  )
}

export function StatsStrip({
  title,
  stats,
  certsTitle,
  certs,
}: {
  title: string
  stats: Stat[]
  certsTitle: string
  certs: string
}) {
  return (
    <section aria-labelledby="stats-h" className="bg-canopy-2 text-mist" data-stats>
      <div data-reveal className="mx-auto max-w-[1240px] px-4 py-12 sm:px-[5vw]">
        <h2 id="stats-h" className="sr-only">
          {title}
        </h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.id} className="border-l-2 border-gold-d/60 pl-4">
              <dd className="font-serif text-[clamp(40px,5vw,64px)] leading-none text-gold-d">
                <Counter value={s.value} plain={s.plain} />
              </dd>
              <dt className="mt-2 text-mist/90">{s.label}</dt>
            </div>
          ))}
        </dl>
        <div className="mt-10 rounded-2xl border border-gold-d/30 p-5">
          <p className="font-medium text-gold-d">{certsTitle}</p>
          <p className="mt-1 text-mist/90">
            <Copy>{certs}</Copy>
          </p>
        </div>
      </div>
    </section>
  )
}
