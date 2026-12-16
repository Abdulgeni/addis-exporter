// biome-ignore-all lint/suspicious/noArrayIndexKey: a fixed drawing; its parts never reorder or change
import type { ReactNode } from 'react'
import type { Backdrop as Kind } from '@/lib/backdrops'

// All drawings are made in code: no image files, no network, and the same output on server and browser.
// They use currentColor, so the page decides the colour and strength. The canvas is 1200 x 600 and is cropped to fit.
const W = 1200
const H = 600

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const f = (n: number) => Math.round(n * 10) / 10
const poly = (pts: [number, number][], close = false) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)},${f(y)}`).join('') + (close ? 'Z' : '')

function blob(cx: number, cy: number, r: number, seed: number, wob = 0.14) {
  const r1 = rng(seed)
  const p1 = r1() * 6
  const p2 = r1() * 6
  const p3 = r1() * 6
  const pts: [number, number][] = []
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    const k = 1 + wob * Math.sin(3 * a + p1) + wob * 0.6 * Math.sin(5 * a + p2) + wob * 0.4 * Math.sin(2 * a + p3)
    pts.push([cx + r * k * Math.cos(a), cy + r * k * Math.sin(a) * 0.82])
  }
  return poly(pts, true)
}

function scene(kind: Kind, id: string): ReactNode {
  const r = rng(kind.length * 7919 + kind.charCodeAt(0) * 131 + kind.charCodeAt(2))
  switch (kind) {
    case 'beans': {
      const items: ReactNode[] = []
      for (let gy = 0; gy < 8; gy++)
        for (let gx = 0; gx < 16; gx++) {
          const x = gx * 80 + 40 + (gy % 2) * 40 + (r() - 0.5) * 30
          const y = gy * 80 + 40 + (r() - 0.5) * 30
          const rot = r() * 360
          const s = 0.8 + r() * 1.1
          items.push(
            <g key={`${gx}-${gy}`} transform={`translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s)})`}>
              <ellipse rx="15" ry="10" />
              <path d="M-13 0Q-5 -6 0 0T13 0" />
            </g>,
          )
        }
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.4">
          {items}
        </g>
      )
    }
    case 'contours': {
      const paths: ReactNode[] = []
      const centres: [number, number, number][] = [
        [330, 330, 11],
        [860, 250, 13],
        [1080, 470, 7],
      ]
      centres.forEach(([cx, cy, n], c) => {
        for (let k = 1; k <= n; k++) paths.push(<path key={`${c}-${k}`} d={blob(cx, cy, k * 34, c * 31 + 5)} />)
      })
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.3">
          {paths}
        </g>
      )
    }
    case 'branch': {
      const out: ReactNode[] = []
      const pt = (t: number): [number, number] => [-40 + t * 1300, 520 - t * 400 + Math.sin(t * 6) * 40]
      out.push(
        <path
          key="m"
          d={poly(Array.from({ length: 41 }, (_, i) => pt(i / 40)))}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />,
      )
      for (let i = 1; i < 18; i++) {
        const t = i / 18
        const [x, y] = pt(t)
        const side = i % 2 ? -1 : 1
        const ang = side * (55 + r() * 25) - 20
        out.push(
          <g key={`l${i}`} transform={`translate(${f(x)} ${f(y)}) rotate(${f(ang)}) scale(${f(1.4 + r() * 0.9)})`}>
            <path d="M0 0Q22 -16 52 0Q22 16 0 0Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M0 0L50 0" stroke="currentColor" strokeWidth="1" />
          </g>,
        )
        if (i % 3 === 0) {
          const cx = x + side * 12
          const cy = y + 30 + r() * 20
          out.push(
            <g key={`c${i}`} stroke="currentColor" fill="none" strokeWidth="1.4">
              <path d={`M${f(x)},${f(y)}Q${f(cx)},${f(y + 12)} ${f(cx)},${f(cy - 8)}`} />
              <circle cx={f(cx)} cy={f(cy)} r="9" />
              <circle cx={f(cx + 15)} cy={f(cy + 8)} r="8" />
            </g>,
          )
        }
      }
      return <>{out}</>
    }
    case 'steam': {
      const out: ReactNode[] = []
      for (let i = 0; i < 14; i++) {
        const x0 = 90 + i * 80 + r() * 30
        const amp = 18 + r() * 26
        const lam = 70 + r() * 60
        const ph = r() * 6
        const pts: [number, number][] = []
        for (let y = H + 20; y > -20; y -= 12) pts.push([x0 + amp * Math.sin(y / lam + ph) * (1 + (H - y) / H), y])
        out.push(<path key={i} d={poly(pts)} strokeWidth={f(1 + r() * 2)} opacity={f(0.5 + r() * 0.5)} />)
      }
      return (
        <g fill="none" stroke="currentColor" strokeLinecap="round">
          {out}
        </g>
      )
    }
    case 'grind': {
      const disc = (cx: number, cy: number, R: number) => (
        <g key={`${cx}`}>
          <circle cx={cx} cy={cy} r={R} />
          <circle cx={cx} cy={cy} r={R * 0.28} />
          {Array.from({ length: 36 }, (_, i) => {
            const a = (i / 36) * Math.PI * 2
            const b = a + 0.32
            return (
              <path
                key={i}
                d={`M${f(cx + R * 0.3 * Math.cos(a))},${f(cy + R * 0.3 * Math.sin(a))}Q${f(cx + R * 0.7 * Math.cos(b))},${f(cy + R * 0.7 * Math.sin(b))} ${f(cx + R * 0.97 * Math.cos(a + 0.5))},${f(cy + R * 0.97 * Math.sin(a + 0.5))}`}
              />
            )
          })}
        </g>
      )
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.2">
          {disc(380, 300, 250)}
          {disc(930, 320, 190)}
        </g>
      )
    }
    case 'globe': {
      const out: ReactNode[] = []
      const cx = 820
      const cy = 300
      const R = 360
      out.push(<circle key="o" cx={cx} cy={cy} r={R} />)
      for (let i = 1; i < 7; i++) out.push(<ellipse key={`m${i}`} cx={cx} cy={cy} rx={f((R * i) / 7)} ry={R} />)
      for (let i = -3; i <= 3; i++) {
        const y = (R * i) / 4
        const w = Math.sqrt(R * R - y * y)
        out.push(<ellipse key={`p${i}`} cx={cx} cy={f(cy + y)} rx={f(w)} ry={f(w * 0.12)} />)
      }
      out.push(<path key="a1" d="M300 470Q560 120 820 250" strokeDasharray="3 9" strokeWidth="2.2" />)
      out.push(<path key="a2" d="M300 470Q650 560 1010 330" strokeDasharray="3 9" strokeWidth="2.2" />)
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.2">
          {out}
        </g>
      )
    }
    case 'terraces': {
      const out: ReactNode[] = []
      for (let j = 0; j < 16; j++) {
        const y = 40 + j * 36
        const ph = j * 0.7
        const pts: [number, number][] = []
        for (let x = -20; x <= W + 20; x += 20)
          pts.push([x, y + 14 * Math.sin(x / 110 + ph) + 6 * Math.sin(x / 41 + ph * 2)])
        out.push(<path key={j} d={poly(pts)} />)
      }
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.4">
          {out}
        </g>
      )
    }
    case 'sprouts': {
      const out: ReactNode[] = []
      for (let gy = 0; gy < 5; gy++)
        for (let gx = 0; gx < 13; gx++) {
          const x = gx * 95 + 50 + (gy % 2) * 45
          const y = gy * 120 + 90
          const h = 34 + r() * 40
          out.push(
            <g key={`${gx}-${gy}`} transform={`translate(${f(x)} ${f(y)})`}>
              <path d={`M0 0Q${f((r() - 0.5) * 10)} ${f(-h / 2)} 0 ${f(-h)}`} />
              <path d={`M0 ${f(-h)}Q-22 ${f(-h - 6)} -26 ${f(-h - 26)}Q-4 ${f(-h - 20)} 0 ${f(-h)}`} />
              <path
                d={`M0 ${f(-h * 0.6)}Q20 ${f(-h * 0.6 - 4)} 24 ${f(-h * 0.6 - 22)}Q4 ${f(-h * 0.6 - 18)} 0 ${f(-h * 0.6)}`}
              />
              <path d="M-14 0L14 0" />
            </g>,
          )
        }
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          {out}
        </g>
      )
    }
    case 'signal': {
      const out: ReactNode[] = []
      for (let i = 1; i <= 9; i++)
        out.push(
          <path
            key={`a${i}`}
            d={`M${f(180 + i * 46)} ${f(300 - i * 38)}A${i * 46} ${i * 46} 0 0 1 ${f(180 + i * 46)} ${f(300 + i * 38)}`}
            opacity={f(1 - i * 0.07)}
          />,
        )
      let y = 400
      const pts: [number, number][] = []
      for (let x = 520; x <= 1200; x += 20) {
        y = Math.min(540, Math.max(300, y + (r() - 0.5) * 60))
        pts.push([x, y])
      }
      out.push(<path key="l" d={poly(pts)} strokeWidth="2.4" />)
      for (const [x, yy] of pts.filter((_, i) => i % 3 === 0))
        out.push(<circle key={`d${x}`} cx={x} cy={f(yy)} r="4" fill="currentColor" />)
      for (let g = 0; g < 7; g++)
        out.push(
          <path key={`g${g}`} d={`M520 ${300 + g * 40}L1200 ${300 + g * 40}`} opacity="0.4" strokeDasharray="2 8" />,
        )
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.3">
          {out}
        </g>
      )
    }
    case 'weave':
      return (
        <>
          <defs>
            <pattern id={`${id}-w`} width="36" height="36" patternUnits="userSpaceOnUse">
              <path d="M0 9H36M0 27H36" stroke="currentColor" strokeWidth="7" opacity="0.5" />
              <path
                d="M9 0V36M27 0V36"
                stroke="currentColor"
                strokeWidth="7"
                opacity="0.5"
                strokeDasharray="14 22"
                strokeDashoffset="-4"
              />
              <path
                d="M9 0V36M27 0V36"
                stroke="currentColor"
                strokeWidth="7"
                opacity="0.9"
                strokeDasharray="14 22"
                strokeDashoffset="-22"
              />
            </pattern>
          </defs>
          <rect width={W} height={H} fill={`url(#${id}-w)`} />
        </>
      )
    case 'rings': {
      const out: ReactNode[] = []
      const cx = 900
      const cy = 300
      for (let i = 1; i <= 6; i++) out.push(<circle key={i} cx={cx} cy={cy} r={i * 52} />)
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2
        out.push(
          <path
            key={`s${i}`}
            d={`M${f(cx + 52 * Math.cos(a))},${f(cy + 52 * Math.sin(a))}L${f(cx + 312 * Math.cos(a))},${f(cy + 312 * Math.sin(a))}`}
          />,
        )
      }
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.2">
          {out}
        </g>
      )
    }
    case 'compass': {
      const out: ReactNode[] = []
      const cx = 880
      const cy = 300
      for (const R of [120, 230, 330]) out.push(<circle key={R} cx={cx} cy={cy} r={R} />)
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2
        const len = i % 6 === 0 ? 30 : 14
        out.push(
          <path
            key={`t${i}`}
            d={`M${f(cx + 330 * Math.cos(a))},${f(cy + 330 * Math.sin(a))}L${f(cx + (330 - len) * Math.cos(a))},${f(cy + (330 - len) * Math.sin(a))}`}
          />,
        )
      }
      out.push(
        <path
          key="star"
          d={`M${cx} ${cy - 230}L${cx + 26} ${cy - 26}L${cx + 230} ${cy}L${cx + 26} ${cy + 26}L${cx} ${cy + 230}L${cx - 26} ${cy + 26}L${cx - 230} ${cy}L${cx - 26} ${cy - 26}Z`}
        />,
      )
      out.push(<path key="route" d="M60 520Q300 400 520 470T760 330" strokeDasharray="2 9" strokeWidth="2.4" />)
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.2">
          {out}
        </g>
      )
    }
    case 'cuprings': {
      const out: ReactNode[] = []
      const spots: [number, number, number][] = [
        [250, 220, 120],
        [760, 360, 150],
        [1060, 140, 90],
        [480, 500, 70],
      ]
      spots.forEach(([cx, cy, R], s) => {
        for (let k = 0; k < 4; k++)
          out.push(
            <path
              key={`${s}-${k}`}
              d={blob(cx + k * 3, cy + k * 2, R - k * 4, s * 17 + k, 0.035)}
              strokeWidth={f(1.2 + (k % 2) * 1.6)}
              opacity={f(0.5 + k * 0.15)}
            />,
          )
        for (let d = 0; d < 9; d++) {
          const a = r() * 6.28
          const rr = R + 10 + r() * 40
          out.push(
            <circle
              key={`d${s}-${d}`}
              cx={f(cx + rr * Math.cos(a))}
              cy={f(cy + rr * Math.sin(a))}
              r={f(1.5 + r() * 4)}
              fill="currentColor"
              stroke="none"
            />,
          )
        }
      })
      return (
        <g fill="none" stroke="currentColor">
          {out}
        </g>
      )
    }
    case 'ripples': {
      const out: ReactNode[] = []
      for (let i = 1; i <= 18; i++) out.push(<circle key={i} cx="0" cy={H} r={i * 74} opacity={f(1 - i * 0.04)} />)
      out.push(<circle key="p" cx="1120" cy="90" r="6" fill="currentColor" />)
      for (let i = 1; i <= 5; i++)
        out.push(<circle key={`q${i}`} cx="1120" cy="90" r={i * 28} opacity={f(0.9 - i * 0.15)} />)
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.3">
          {out}
        </g>
      )
    }
    case 'pouches': {
      const out: ReactNode[] = []
      for (let gy = 0; gy < 4; gy++)
        for (let gx = 0; gx < 9; gx++) {
          const x = gx * 140 + 60 + (gy % 2) * 60
          const y = gy * 150 + 40
          const rot = (r() - 0.5) * 24
          out.push(
            <g key={`${gx}-${gy}`} transform={`translate(${f(x)} ${f(y)}) rotate(${f(rot)})`}>
              <path d="M0 14Q-6 60 4 96Q40 102 76 96Q86 60 76 14Z" />
              <path d="M-4 14Q38 4 80 14" />
              <path d="M2 28Q38 22 74 28" />
              <path d="M30 56Q38 46 46 56Q38 70 30 56Z" />
            </g>,
          )
        }
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
          {out}
        </g>
      )
    }
    case 'hex':
      return (
        <>
          <defs>
            <pattern id={`${id}-h`} width="60" height="104" patternUnits="userSpaceOnUse" patternTransform="scale(1.1)">
              <path
                d="M30 0L60 17V52L30 69L0 52V17Z M30 69V104 M0 52L-30 69 M60 52L90 69"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <circle cx="30" cy="35" r="5" fill="currentColor" opacity="0.7" />
            </pattern>
          </defs>
          <rect width={W} height={H} fill={`url(#${id}-h)`} />
        </>
      )
    case 'diag':
      return (
        <>
          <defs>
            <pattern id={`${id}-d`} width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <path d="M0 0V22" stroke="currentColor" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width={W} height={H} fill={`url(#${id}-d)`} />
        </>
      )
    case 'dotgrid':
      return (
        <>
          <defs>
            <pattern id={`${id}-g`} width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="14" cy="14" r="2.6" fill="currentColor" />
            </pattern>
          </defs>
          <rect width={W} height={H} fill={`url(#${id}-g)`} />
        </>
      )
  }
}

/** A decorative drawing. `id` keeps pattern ids unique when two drawings share a page. */
export function BackdropArt({ kind, id, className = '' }: { kind: Kind; id: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      data-backdrop={kind}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    >
      {scene(kind, id)}
    </svg>
  )
}
