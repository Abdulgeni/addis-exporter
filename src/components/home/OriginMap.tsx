'use client'

import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Copy } from '@/components/Copy'
import { MAP_H, MAP_W, outlinePath, project, routePath, ZONES } from '@/lib/origin-map'

type Props = { geraSites: string[]; southSites: string[]; heading?: 'h2' | 'h3' }

/**
 * The journey is drawn with a moving dot along the real path length. With reduced motion, or before the map scrolls
 * into view, the whole route is simply drawn. The site list below the map is the text version of the same facts.
 */
export function OriginMap({ geraSites, southSites, heading: Heading = 'h3' }: Props) {
  const t = useTranslations('originMap')
  const routes = routePath()
  const fig = useRef<HTMLElement>(null)
  const paths = useRef<(SVGPathElement | null)[]>([])
  const dot = useRef<SVGCircleElement>(null)
  const raf = useRef(0)
  const [drawn, setDrawn] = useState(0) // 0 = nothing yet, 1 = route fully drawn

  const play = useCallback(() => {
    cancelAnimationFrame(raf.current)
    const list = paths.current.filter((p): p is SVGPathElement => Boolean(p))
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || list.length === 0) {
      for (const p of list) p.style.strokeDashoffset = '0'
      setDrawn(1)
      return
    }
    const lens = list.map((p) => p.getTotalLength())
    list.forEach((p, i) => {
      p.style.strokeDasharray = `${lens[i]}`
      p.style.strokeDashoffset = `${lens[i]}`
    })
    const dur = [1500, 1500, 1800] // gera, south, port
    const start = performance.now()
    const ease = (x: number) => 1 - (1 - x) ** 3
    const tick = (now: number) => {
      const el = now - start
      let done = true
      let head: DOMPoint | null = null
      list.forEach((p, i) => {
        const begin = i === 2 ? 1500 : 0
        const k = Math.min(1, Math.max(0, (el - begin) / dur[i]))
        p.style.strokeDashoffset = `${lens[i] * (1 - ease(k))}`
        if (k < 1) done = false
        if (k > 0 && (i === 2 || k < 1)) head = p.getPointAtLength(lens[i] * ease(k))
      })
      const d = dot.current
      if (d && head) {
        d.setAttribute('cx', String((head as DOMPoint).x))
        d.setAttribute('cy', String((head as DOMPoint).y))
        d.setAttribute('opacity', '1')
      }
      if (done) {
        d?.setAttribute('opacity', '0')
        // Once drawn, the lines go back to dashes so the route reads as a path, not a solid rule.
        for (const p of list) p.style.strokeDasharray = ''
        setDrawn(1)
      } else raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }, [])

  useEffect(() => {
    const el = fig.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect()
          play()
        }
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf.current)
    }
  }, [play])

  const g = project([ZONES.gera.lon, ZONES.gera.lat])
  const s = project([ZONES.south.lon, ZONES.south.lat])
  const a = project([ZONES.addis.lon, ZONES.addis.lat])
  const pin = (x: number, y: number, label: string, dx: number, anchor: 'start' | 'end') => (
    <g>
      <circle cx={x} cy={y} r="16" fill="#b3122e" fillOpacity="0.2" />
      <circle cx={x} cy={y} r="7" fill="#b3122e" stroke="#ffffff" strokeWidth="2" />
      <text x={x + dx} y={y + 5} textAnchor={anchor} fill="#16100b" fontSize="16" fontWeight="600">
        {label}
      </text>
    </g>
  )

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_1fr]" data-origin-map>
      <figure ref={fig} className="m-0">
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="img" aria-label={t('alt')} className="h-auto w-full">
          <defs>
            <linearGradient id="om-land" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e6eee7" />
              <stop offset="1" stopColor="#9ec4ad" />
            </linearGradient>
          </defs>
          <path d={outlinePath()} fill="url(#om-land)" stroke="#7d3e23" strokeWidth="2" strokeLinejoin="round" />
          {[routes.gera, routes.south, routes.port].map((d, i) => (
            <path
              key={d}
              ref={(el) => {
                paths.current[i] = el
              }}
              d={d}
              fill="none"
              stroke="#b3122e"
              strokeWidth="3"
              strokeLinecap="round"
              className={drawn ? 'route-dash' : ''}
            />
          ))}
          {pin(g[0], g[1], t('gera'), -22, 'end')}
          {pin(s[0], s[1], t('south'), 22, 'start')}
          <g>
            <rect
              x={a[0] - 8}
              y={a[1] - 8}
              width="16"
              height="16"
              rx="3"
              fill="#16100b"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <text x={a[0] + 16} y={a[1] + 5} fill="#16100b" fontSize="16" fontWeight="600">
              {t('addis')}
            </text>
          </g>
          <circle ref={dot} r="6" fill="#16100b" stroke="#e5b66e" strokeWidth="3" opacity="0" />
        </svg>
        <figcaption className="mt-3 flex flex-wrap items-center gap-3 text-sm text-black/70">
          <span>
            <Copy>{t('port')}</Copy>
          </span>
          <button
            type="button"
            onClick={play}
            className="min-h-11 rounded-full border border-roast/40 px-4 py-2 font-medium text-roast"
          >
            {t('play')}
          </button>
        </figcaption>
      </figure>
      <div>
        <Heading className="text-2xl">{t('listTitle')}</Heading>
        <ul className="mt-4 grid gap-3 text-lg">
          <li>{t('geraSites', { sites: geraSites.join(', ') })}</li>
          <li>{t('southSites', { sites: southSites.join(', ') })}</li>
        </ul>
        <p className="mt-5 max-w-[56ch] text-black/75">{t('intro')}</p>
      </div>
    </div>
  )
}
