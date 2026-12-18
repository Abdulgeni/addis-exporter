'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { FLAVOUR_AXES } from '@/lib/constants'
import { type Axis, matchLots, type TasteLot } from '@/lib/taste'

const SIZE = 360
const C = SIZE / 2
const R_OUT = 168
const R_IN = 62

const polar = (r: number, a: number) => [C + r * Math.cos(a), C + r * Math.sin(a)] as const
function arc(i: number, n: number) {
  const gap = 0.02
  const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / n + gap
  const a1 = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / n - gap
  const [x0, y0] = polar(R_OUT, a0)
  const [x1, y1] = polar(R_OUT, a1)
  const [x2, y2] = polar(R_IN, a1)
  const [x3, y3] = polar(R_IN, a0)
  return `M${x0},${y0} A${R_OUT},${R_OUT} 0 0 1 ${x1},${y1} L${x2},${y2} A${R_IN},${R_IN} 0 0 0 ${x3},${y3} Z`
}

// Segment fills run from light gold to deep forest so the wheel reads as one family; picked segments turn cherry.
const FILL = ['#e8d7a4', '#cfc488', '#9cc39a', '#53ad87', '#17825f', '#0b4a39']
const TEXT = ['#1c150f', '#1c150f', '#1c150f', '#1c150f', '#ffffff', '#ffffff']

export function TasteMatcher({ lots }: { lots: TasteLot[] }) {
  const t = useTranslations('taste')
  const tOffer = useTranslations('offer')
  const [picked, setPicked] = useState<Axis[]>([])
  const toggle = (a: Axis) => setPicked((p) => (p.includes(a) ? p.filter((x) => x !== a) : [...p, a]))
  const fits = matchLots(picked, lots)
  const n = FLAVOUR_AXES.length

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,420px)_1fr]" data-taste>
      <div>
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={t('wheelLabel')}
          className="mx-auto h-auto w-full max-w-[420px] select-none"
        >
          {FLAVOUR_AXES.map((a, i) => {
            const on = picked.includes(a)
            const mid = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / n
            const [tx, ty] = polar((R_OUT + R_IN) / 2, mid)
            return (
              // biome-ignore lint/a11y/noStaticElementInteractions: the wheel is a pointer shortcut; the checkboxes beside it are the keyboard and screen-reader controls
              <g
                key={a}
                className="wheel-seg cursor-pointer"
                style={{ '--i': i } as React.CSSProperties}
                onClick={() => toggle(a)}
                data-axis={a}
              >
                <path
                  d={arc(i, n)}
                  fill={on ? '#b3122e' : FILL[i]}
                  stroke="#f9f6f2"
                  strokeWidth="2"
                  className="transition-colors duration-300"
                />
                <text
                  x={tx}
                  y={ty}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="15"
                  fontWeight="600"
                  fill={on ? '#ffffff' : TEXT[i]}
                >
                  {t(`axes.${a}`)}
                </text>
              </g>
            )
          })}
          <circle cx={C} cy={C} r={R_IN - 6} fill="#16100b" />
          <text
            x={C}
            y={C}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="16"
            fill="#f7f2eb"
            fontFamily="serif"
          >
            {t('centre')}
          </text>
        </svg>
      </div>

      <div className="grid content-start gap-8">
        <fieldset>
          <legend className="text-xl font-medium">{t('pick')}</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {FLAVOUR_AXES.map((a) => (
              <label
                key={a}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-black/20 bg-white p-3 has-[:checked]:border-roast has-[:checked]:bg-bean-2"
              >
                <input
                  type="checkbox"
                  checked={picked.includes(a)}
                  onChange={() => toggle(a)}
                  className="mt-1 size-5"
                />
                <span>
                  <span className="block font-medium">{t(`axes.${a}`)}</span>
                  <span className="block text-sm text-black/70">{t(`notes.${a}`)}</span>
                </span>
              </label>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <p role="status" className="text-sm text-black/70">
              {t('chosen', { count: picked.length })}
            </p>
            {picked.length ? (
              <button
                type="button"
                onClick={() => setPicked([])}
                className="min-h-11 rounded-full border border-roast/40 px-4 py-2 text-sm font-medium"
              >
                {t('reset')}
              </button>
            ) : null}
          </div>
        </fieldset>

        <section aria-labelledby="taste-results-h" aria-live="polite">
          <h2 id="taste-results-h" className="text-2xl">
            {t('results')}
          </h2>
          {lots.length === 0 ? (
            <p className="mt-4">{t('empty')}</p>
          ) : picked.length === 0 ? (
            <p className="mt-4">{t('none')}</p>
          ) : (
            <>
              <ol className="mt-4 grid gap-4">
                {fits.map(({ lot, fit }) => (
                  <li
                    key={lot.lotId}
                    className="card-tex rounded-2xl border border-black/10 bg-white p-5"
                    data-fit={lot.lotId}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="rounded-full bg-cherry px-3 py-1 font-medium text-white">
                        {t('match', { pct: fit })}
                      </span>
                      {lot.illustrative ? (
                        <span className="rounded-full border border-black/30 px-3 py-1">{tOffer('illustrative')}</span>
                      ) : null}
                      <span className="ml-auto font-mono text-black/70">{lot.lotId}</span>
                    </div>
                    <h3 className="mt-3 text-2xl">
                      {lot.name}
                      {lot.name !== lot.process ? (
                        <span className="text-black/60"> · {tOffer(`processValues.${lot.process}`)}</span>
                      ) : null}
                    </h3>
                    {lot.score != null ? <p className="mt-1 text-sm">{t('score', { score: lot.score })}</p> : null}
                    {lot.notes.length ? <p className="mt-2 text-black/80">{lot.notes.join(' · ')}</p> : null}
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-bean-2" aria-hidden="true">
                      <div
                        className="h-full rounded-full bg-cherry transition-[width] duration-700"
                        style={{ width: `${fit}%` }}
                      />
                    </div>
                    <Link
                      href={`/coffee/${lot.lotId}`}
                      className="mt-4 inline-flex min-h-11 items-center rounded-full bg-canopy px-5 py-2 font-medium text-mist"
                    >
                      {t('view')}
                    </Link>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-sm text-black/70">{t('fitNote')}</p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
