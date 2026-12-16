import { getTranslations } from 'next-intl/server'
import { type ChartKey, chartGeometry, type Reading } from '@/lib/portal'
import { eatStamp } from '@/lib/trace-sim'

// The drawing is 640 units wide and scales to the screen, so text is sized to stay about 10 px on a phone.
const W = 640
const H = 260
const M = { l: 52, r: 14, t: 12, b: 34 }

/** One series of real readings as a static SVG line chart: no script, readable by a screen reader through its text. */
export async function ReadingsChart({
  id,
  readings,
  k,
  title,
  unit,
  color,
  fixed,
}: {
  id: string
  readings: Reading[]
  k: ChartKey
  title: string
  unit: string
  color: string
  fixed: number
}) {
  const t = await getTranslations('portal.shipment')
  const iw = W - M.l - M.r
  const ih = H - M.t - M.b
  const g = chartGeometry(readings, k, iw, ih)
  if (g.points === 0) return null
  const values = readings.map((r) => r[k]).filter((v): v is number => typeof v === 'number')
  const fmt = (v: number) => `${v.toFixed(fixed)} ${unit}`
  const desc = t('chartDesc', {
    count: g.points,
    min: fmt(Math.min(...values)),
    max: fmt(Math.max(...values)),
    latest: fmt(values[values.length - 1]),
  })
  const first = eatStamp(Date.parse(readings[0].at)).slice(0, 10)
  const last = eatStamp(Date.parse(readings[readings.length - 1].at)).slice(0, 10)
  return (
    <figure className="keep-light grid gap-2 rounded-xl p-3">
      <figcaption className="font-medium">{title}</figcaption>
      <svg
        role="img"
        aria-labelledby={`${id}-t ${id}-d`}
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        style={{ maxWidth: W }}
      >
        <title id={`${id}-t`}>{title}</title>
        <desc id={`${id}-d`}>{desc}</desc>
        <g transform={`translate(${M.l} ${M.t})`}>
          {g.yTicks.map((tick) => (
            <g key={tick.label}>
              <line x1={0} x2={iw} y1={tick.y} y2={tick.y} stroke="#d8dedb" strokeWidth={1} />
              <text x={-8} y={tick.y + 6} textAnchor="end" fontSize={18} fill="#4b5a53">
                {tick.label}
              </text>
            </g>
          ))}
          <path d={g.d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
          <text x={0} y={ih + 26} fontSize={18} fill="#4b5a53">
            {first}
          </text>
          <text x={iw} y={ih + 26} fontSize={18} fill="#4b5a53" textAnchor="end">
            {last}
          </text>
        </g>
      </svg>
    </figure>
  )
}
