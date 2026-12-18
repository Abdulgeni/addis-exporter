// biome-ignore-all lint/suspicious/noArrayIndexKey: a fixed drawing whose parts never reorder
import type { ReactNode } from 'react'
import type { Backdrop as Kind } from '@/lib/backdrops'

// Every drawing is made in code: no image files, no network, and the same result on the server and in the browser.
// They are drawn in currentColor, so the page decides colour and strength. The canvas is 1200 x 600 and is cropped to fit.
const W = 1200
const H = 600

/** A small repeatable random source, so a drawing looks scattered yet is identical on every render. */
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

/** An irregular closed shape: a circle pushed about by three slow waves. */
function blob(cx: number, cy: number, r: number, seed: number, wob = 0.14, squash = 0.82) {
  const r1 = rng(seed)
  const p1 = r1() * 6
  const p2 = r1() * 6
  const p3 = r1() * 6
  const pts: [number, number][] = []
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    const k = 1 + wob * Math.sin(3 * a + p1) + wob * 0.6 * Math.sin(5 * a + p2) + wob * 0.4 * Math.sin(2 * a + p3)
    pts.push([cx + r * k * Math.cos(a), cy + r * k * Math.sin(a) * squash])
  }
  return poly(pts, true)
}

/** A leaf with a midrib and engraved veins, drawn from the origin along +x. */
function engravedLeaf(len: number, wide: number, veins = 5) {
  const parts = [`M0 0Q${f(len * 0.42)} ${f(-wide)} ${f(len)} 0Q${f(len * 0.42)} ${f(wide)} 0 0Z`, `M0 0L${f(len)} 0`]
  for (let i = 1; i <= veins; i++) {
    const t = i / (veins + 1)
    const x = len * t
    const w = wide * Math.sin(Math.PI * t) * 0.78
    parts.push(`M${f(x)} 0Q${f(x + len * 0.12)} ${f(-w * 0.6)} ${f(x + len * 0.2)} ${f(-w)}`)
    parts.push(`M${f(x)} 0Q${f(x + len * 0.12)} ${f(w * 0.6)} ${f(x + len * 0.2)} ${f(w)}`)
  }
  return parts.join('')
}

/** Short parallel strokes, the way an engraving shades an area. */
function hatch(x: number, y: number, w: number, h: number, step: number, slant = 0.6) {
  const out: string[] = []
  for (let i = -h; i < w; i += step) out.push(`M${f(x + i)},${f(y + h)}L${f(x + i + h * slant)},${f(y)}`)
  return out.join('')
}

function scene(kind: Kind, id: string): ReactNode {
  const r = rng(kind.length * 7919 + kind.charCodeAt(0) * 131 + kind.charCodeAt(2) * 17)
  switch (kind) {
    // ---- botanical and engraving -------------------------------------------------------------
    case 'cherries': {
      const out: ReactNode[] = []
      const pt = (t: number): [number, number] => [-60 + t * 1330, 540 - t * 430 + Math.sin(t * 5.6) * 46]
      out.push(<path key="m" d={poly(Array.from({ length: 49 }, (_, i) => pt(i / 48)))} strokeWidth="3.4" />)
      for (let i = 1; i < 16; i++) {
        const t = i / 16
        const [x, y] = pt(t)
        const side = i % 2 ? -1 : 1
        const ang = side * (52 + r() * 22) - 18
        const s = 1.5 + r() * 0.7
        out.push(
          <g key={`l${i}`} transform={`translate(${f(x)} ${f(y)}) rotate(${f(ang)}) scale(${f(s)})`}>
            <path d={engravedLeaf(44, 15)} strokeWidth="1.1" />
          </g>,
        )
        if (i % 3 === 1) {
          const cx = x + side * 16
          const cy = y + 34 + r() * 22
          out.push(
            <g key={`c${i}`} strokeWidth="1.5">
              <path d={`M${f(x)},${f(y)}Q${f(cx)},${f(y + 14)} ${f(cx)},${f(cy - 10)}`} />
              <path d={`M${f(x)},${f(y)}Q${f(cx + 17)},${f(y + 16)} ${f(cx + 18)},${f(cy + 2)}`} />
              <circle cx={f(cx)} cy={f(cy)} r="11" />
              <path d={`M${f(cx - 5)} ${f(cy - 7)}A7 7 0 0 1 ${f(cx + 2)} ${f(cy - 9)}`} strokeWidth="1" />
              <circle cx={f(cx + 18)} cy={f(cy + 11)} r="9.5" />
              <path d={`M${f(cx + 14)} ${f(cy + 5)}A6 6 0 0 1 ${f(cx + 20)} ${f(cy + 3)}`} strokeWidth="1" />
            </g>,
          )
        }
      }
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
          {out}
        </g>
      )
    }
    case 'engrave': {
      const out: ReactNode[] = []
      // sun and its rays, top right
      out.push(<circle key="sun" cx="980" cy="120" r="58" strokeWidth="1.6" />)
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2
        const l = i % 2 ? 22 : 38
        out.push(
          <path
            key={`ray${i}`}
            d={`M${f(980 + 70 * Math.cos(a))},${f(120 + 70 * Math.sin(a))}L${f(980 + (70 + l) * Math.cos(a))},${f(120 + (70 + l) * Math.sin(a))}`}
          />,
        )
      }
      // hatched hills
      for (let j = 0; j < 3; j++) {
        const base = 250 + j * 70
        const pts: [number, number][] = []
        for (let x = -20; x <= W + 20; x += 24)
          pts.push([x, base + 42 * Math.sin(x / (150 + j * 40) + j * 1.6) + 16 * Math.sin(x / 57 + j)])
        out.push(<path key={`h${j}`} d={poly(pts)} strokeWidth="1.8" />)
        out.push(
          <path
            key={`hh${j}`}
            d={hatch(-40, base + 14, W + 80, 26 + j * 6, 16 + j * 5)}
            strokeWidth="0.8"
            opacity="0.75"
          />,
        )
      }
      // drying beds in perspective
      for (let b = 0; b < 4; b++) {
        const y = 468 + b * 32
        const inset = 150 - b * 38
        out.push(<path key={`b${b}`} d={`M${f(inset)} ${y}L${f(W - inset)} ${y}`} strokeWidth="1.6" />)
        out.push(
          <path key={`bh${b}`} d={hatch(inset, y + 4, W - inset * 2, 18, 22, 0.35)} strokeWidth="0.7" opacity="0.7" />,
        )
      }
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
          {out}
        </g>
      )
    }
    case 'sprouts': {
      const out: ReactNode[] = []
      for (let gy = 0; gy < 5; gy++)
        for (let gx = 0; gx < 13; gx++) {
          const x = gx * 95 + 50 + (gy % 2) * 45
          const y = gy * 120 + 95
          const h = 34 + r() * 42
          out.push(
            <g key={`${gx}-${gy}`} transform={`translate(${f(x)} ${f(y)})`}>
              <path d={`M0 0Q${f((r() - 0.5) * 12)} ${f(-h / 2)} 0 ${f(-h)}`} />
              <path d={`M0 ${f(-h)}Q-23 ${f(-h - 7)} -27 ${f(-h - 27)}Q-4 ${f(-h - 21)} 0 ${f(-h)}`} />
              <path
                d={`M0 ${f(-h * 0.6)}Q21 ${f(-h * 0.6 - 5)} 25 ${f(-h * 0.6 - 23)}Q4 ${f(-h * 0.6 - 19)} 0 ${f(-h * 0.6)}`}
              />
              <path d="M-15 0L15 0" />
            </g>,
          )
        }
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          {out}
        </g>
      )
    }

    // ---- monoline doodles --------------------------------------------------------------------
    case 'cups': {
      const out: ReactNode[] = []
      const cupSaucer = (
        <>
          <path d="M-26 -16H26L22 16Q0 24 -22 16Z" />
          <path d="M26 -10Q44 -8 42 4T24 12" />
          <path d="M-34 22Q0 34 34 22" />
          <path d="M-8 -26Q2 -34 -4 -42T2 -56" strokeWidth="1.1" />
          <path d="M10 -26Q20 -34 14 -42T20 -56" strokeWidth="1.1" />
        </>
      )
      const moka = (
        <>
          <path d="M-18 4L-13 30H13L18 4Z" />
          <path d="M-20 4H20" />
          <path d="M-15 4L-11 -22H11L15 4Z" />
          <path d="M-11 -22H11" />
          <path d="M11 -18L24 -26L20 -12" />
          <path d="M-15 -4Q-30 -2 -28 8T-14 14" />
        </>
      )
      const toGo = (
        <>
          <path d="M-16 -14L-12 26H12L16 -14Z" />
          <path d="M-20 -14H20L18 -22H-18Z" />
          <path d="M-8 -30Q0 -38 -4 -46" strokeWidth="1.1" />
          <path d="M-13 6H13" />
        </>
      )
      const swirl = <path d="M-28 10Q-10 -16 6 2T32 -6" strokeWidth="1.4" />
      const art = [cupSaucer, moka, toGo, swirl]
      for (let gy = 0; gy < 4; gy++)
        for (let gx = 0; gx < 8; gx++) {
          const x = gx * 155 + 80 + (gy % 2) * 70 + (r() - 0.5) * 26
          const y = gy * 150 + 80 + (r() - 0.5) * 26
          const k = Math.floor(r() * 4)
          out.push(
            <g
              key={`${gx}-${gy}`}
              transform={`translate(${f(x)} ${f(y)}) rotate(${f((r() - 0.5) * 22)}) scale(${f(0.78 + r() * 0.5)})`}
            >
              {art[k]}
            </g>,
          )
        }
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {out}
        </g>
      )
    }

    // ---- seamless repeats --------------------------------------------------------------------
    case 'gear': {
      const out: ReactNode[] = []
      const pourOver = (
        <>
          <path d="M-22 -26H22L8 2H-8Z" />
          <path d="M-18 8H18L14 30Q0 36 -14 30Z" />
          <path d="M-8 2V8" />
          <path d="M18 16Q30 18 28 26" />
        </>
      )
      const grinder = (
        <>
          <rect x="-20" y="-6" width="40" height="34" rx="3" />
          <path d="M-16 -6V-22Q0 -30 16 -22V-6" />
          <path d="M0 -26V-38H14" />
          <circle cx="16" cy="-38" r="4" />
          <path d="M-12 14H12" />
        </>
      )
      const kettle = (
        <>
          <path d="M-20 0Q-22 26 0 30Q22 26 20 0Z" />
          <path d="M-20 0Q0 -8 20 0" />
          <path d="M-4 -8V-16H8" />
          <path d="M16 -4Q34 -10 30 -30" />
          <path d="M-14 -6Q-26 -14 -16 -22" />
        </>
      )
      const moka2 = (
        <>
          <path d="M-16 4L-11 28H11L16 4Z" />
          <path d="M-18 4H18" />
          <path d="M-13 4L-9 -20H9L13 4Z" />
          <path d="M9 -16L22 -24L18 -10" />
        </>
      )
      const art = [pourOver, grinder, kettle, moka2]
      for (let gy = 0; gy < 5; gy++)
        for (let gx = 0; gx < 10; gx++) {
          const x = gx * 126 + 64 + (gy % 2) * 63
          const y = gy * 124 + 70
          out.push(
            <g key={`${gx}-${gy}`} transform={`translate(${f(x)} ${f(y)}) scale(0.92)`}>
              {art[(gx + gy * 3) % 4]}
            </g>,
          )
        }
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          {out}
        </g>
      )
    }
    case 'beans': {
      const items: ReactNode[] = []
      for (let gy = 0; gy < 8; gy++)
        for (let gx = 0; gx < 16; gx++) {
          const x = gx * 80 + 40 + (gy % 2) * 40 + (r() - 0.5) * 30
          const y = gy * 80 + 40 + (r() - 0.5) * 30
          items.push(
            <g
              key={`${gx}-${gy}`}
              transform={`translate(${f(x)} ${f(y)}) rotate(${f(r() * 360)}) scale(${f(0.8 + r() * 1.1)})`}
            >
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
    case 'pouches': {
      const out: ReactNode[] = []
      for (let gy = 0; gy < 4; gy++)
        for (let gx = 0; gx < 9; gx++) {
          const x = gx * 140 + 60 + (gy % 2) * 60
          const y = gy * 150 + 40
          out.push(
            <g key={`${gx}-${gy}`} transform={`translate(${f(x)} ${f(y)}) rotate(${f((r() - 0.5) * 22)})`}>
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
    case 'burlap':
      return (
        <>
          <defs>
            <pattern id={`${id}-b`} width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M0 4H16M0 12H16" stroke="currentColor" strokeWidth="2.6" opacity="0.55" />
              <path d="M4 0V16M12 0V16" stroke="currentColor" strokeWidth="2.6" opacity="0.55" strokeDasharray="6 10" />
              <path
                d="M4 0V16"
                stroke="currentColor"
                strokeWidth="2.6"
                opacity="0.8"
                strokeDasharray="6 10"
                strokeDashoffset="-8"
              />
              <path d="M12 0V16" stroke="currentColor" strokeWidth="2.6" opacity="0.8" strokeDasharray="6 10" />
            </pattern>
          </defs>
          <rect width={W} height={H} fill={`url(#${id}-b)`} />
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

    // ---- watercolour, stains and grunge ------------------------------------------------------
    case 'stains': {
      const out: ReactNode[] = []
      // cup-sized rings, overlapping the way a table gathers them through a morning
      const spots: [number, number, number][] = [
        [170, 180, 66],
        [238, 268, 52],
        [430, 128, 74],
        [560, 330, 58],
        [392, 452, 63],
        [742, 212, 70],
        [820, 378, 49],
        [980, 142, 57],
        [1068, 318, 67],
        [930, 496, 54],
        [640, 520, 44],
        [1140, 520, 48],
      ]
      spots.forEach(([cx, cy, R], s) => {
        // the pale wash a cup leaves inside the ring
        out.push(
          <path
            key={`w${s}`}
            d={blob(cx, cy, R - 8, s * 23 + 3, 0.05, 0.95)}
            fill="currentColor"
            opacity="0.07"
            stroke="none"
          />,
        )
        // the ring itself: a few passes, so the edge looks wet rather than drawn
        for (let k = 0; k < 4; k++)
          out.push(
            <path
              key={`${s}-${k}`}
              d={blob(cx + k * 2.5, cy + k * 2, R - k * 3.5, s * 17 + k, 0.045, 0.95)}
              strokeWidth={f(1.4 + (k % 2) * 2.4)}
              opacity={f(0.45 + k * 0.17)}
            />,
          )
        // droplets and splatter
        for (let d = 0; d < 6; d++) {
          const a = r() * 6.28
          const rr = R + 8 + r() * 34
          out.push(
            <circle
              key={`d${s}-${d}`}
              cx={f(cx + rr * Math.cos(a))}
              cy={f(cy + rr * Math.sin(a) * 0.92)}
              r={f(1.2 + r() * 3.4)}
              fill="currentColor"
              opacity={f(0.3 + r() * 0.5)}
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

    // ---- abstract ----------------------------------------------------------------------------
    case 'waves': {
      const out: ReactNode[] = []
      for (let i = 1; i <= 9; i++)
        out.push(
          <path
            key={`q${i}`}
            d={`M0,${f(H - i * 62)}A${i * 62} ${i * 62} 0 0 1 ${f(i * 62)},${H}`}
            strokeWidth={i % 3 === 0 ? '3' : '1.3'}
            opacity={f(1 - i * 0.05)}
          />,
        )
      out.push(<circle key="big" cx="880" cy="190" r="168" strokeWidth="1.6" />)
      out.push(
        <path key="half" d="M712 190A168 168 0 0 1 1048 190Z" fill="currentColor" opacity="0.07" stroke="none" />,
      )
      for (let b = 0; b < 7; b++) {
        const y = 390 + b * 26
        out.push(
          <path
            key={`band${b}`}
            d={`M${f(560 + b * 18)} ${y}H${f(1200 - b * 10)}`}
            strokeWidth={f(1 + (b % 3))}
            opacity={f(0.8 - b * 0.08)}
          />,
        )
      }
      out.push(
        <rect key="sq" x="300" y="70" width="150" height="150" strokeWidth="1.4" transform="rotate(14 375 145)" />,
      )
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
          {out}
        </g>
      )
    }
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

    // ---- places and process ------------------------------------------------------------------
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
