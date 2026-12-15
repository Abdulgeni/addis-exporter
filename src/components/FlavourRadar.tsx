import { FLAVOUR_AXES } from '@/lib/constants'

type Props = {
  values: Record<(typeof FLAVOUR_AXES)[number], number | null>
  labels: Record<string, string>
  ariaLabel: string
  size?: number
}

/** A six-axis radar drawn as plain SVG: no script, works in print and with a screen reader (title + values). */
export function FlavourRadar({ values, labels, ariaLabel, size = 280 }: Props) {
  const c = size / 2
  const r = size * 0.33
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / FLAVOUR_AXES.length
    return [c + Math.cos(a) * r * (v / 10), c + Math.sin(a) * r * (v / 10)] as const
  }
  const poly = (v: number) => FLAVOUR_AXES.map((_, i) => pt(i, v).join(',')).join(' ')
  const shape = FLAVOUR_AXES.map((a, i) => pt(i, values[a] ?? 0).join(',')).join(' ')
  const desc = FLAVOUR_AXES.map((a) => `${labels[a]} ${values[a] ?? '–'}`).join(', ')
  return (
    <svg
      role="img"
      aria-label={`${ariaLabel}: ${desc}`}
      viewBox={`0 0 ${size} ${size}`}
      className="h-auto w-full max-w-[320px]"
    >
      {[2.5, 5, 7.5, 10].map((g) => (
        <polygon key={g} points={poly(g)} fill="none" stroke="currentColor" strokeOpacity={0.18} />
      ))}
      {FLAVOUR_AXES.map((a, i) => {
        const [x, y] = pt(i, 10)
        const [lx, ly] = pt(i, 11.9)
        return (
          <g key={a}>
            <line x1={c} y1={c} x2={x} y2={y} stroke="currentColor" strokeOpacity={0.18} />
            <text x={lx} y={ly} fontSize={11} textAnchor="middle" dominantBaseline="middle" fill="currentColor">
              {labels[a]}
            </text>
          </g>
        )
      })}
      <polygon points={shape} fill="#d9b66e" fillOpacity={0.45} stroke="#8a6a1f" strokeWidth={2} />
    </svg>
  )
}
