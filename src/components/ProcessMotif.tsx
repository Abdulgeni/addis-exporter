// biome-ignore-all lint/suspicious/noArrayIndexKey: a fixed drawing whose parts never reorder
import type { ReactNode } from 'react'

/** The four processes, each drawn as a small mark so a lot card says what it is before the text is read. */
const MOTIF: Record<string, ReactNode> = {
  // washed: water, and the channel it runs down
  Washed: (
    <>
      <path d="M6 44Q24 30 42 44T78 44" />
      <path d="M6 56Q24 42 42 56T78 56" />
      <path d="M6 68Q24 54 42 68T78 68" />
      <path d="M30 14Q40 26 40 32a8 8 0 0 1-16 0c0-6 6-18 6-18Z" />
    </>
  ),
  // natural: whole cherries drying in the sun
  Natural: (
    <>
      <circle cx="54" cy="24" r="13" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2
        return (
          <path
            key={i}
            d={`M${(54 + 18 * Math.cos(a)).toFixed(1)},${(24 + 18 * Math.sin(a)).toFixed(1)}L${(54 + 24 * Math.cos(a)).toFixed(1)},${(24 + 24 * Math.sin(a)).toFixed(1)}`}
          />
        )
      })}
      <circle cx="20" cy="60" r="11" />
      <circle cx="44" cy="68" r="9" />
      <path d="M4 80H80" />
    </>
  ),
  // honey: a comb, and a drop of mucilage
  Honey: (
    <>
      <path d="M26 12L42 21v18l-16 9-16-9V21Z" />
      <path d="M58 30L74 39v18l-16 9-16-9V39Z" />
      <path d="M50 62q10 14 10 20a10 10 0 0 1-20 0c0-6 10-20 10-20Z" />
    </>
  ),
  // experimental: a flask, and what is rising in it
  Experimental: (
    <>
      <path d="M32 10h20M38 10v22L20 68a8 8 0 0 0 7 12h30a8 8 0 0 0 7-12L46 32V10" />
      <path d="M27 58h30" />
      <circle cx="36" cy="66" r="4" />
      <circle cx="48" cy="70" r="3" />
      <circle cx="43" cy="60" r="2.5" />
    </>
  ),
}

/** A faint mark in the corner of a lot card. Decorative: the process is in the card's text as well. */
export function ProcessMotif({ process }: { process: string }) {
  // the stored values are capitalised ('Washed'), but accept any casing
  const key = process.charAt(0).toUpperCase() + process.slice(1).toLowerCase()
  const art = MOTIF[key]
  if (!art) return null
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      data-motif={key}
      viewBox="0 0 84 84"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute -top-3 -right-4 h-32 w-32 text-roast/[0.13]"
    >
      {art}
    </svg>
  )
}
