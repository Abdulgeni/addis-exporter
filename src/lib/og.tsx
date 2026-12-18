import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'

// Share images (the picture a link shows in a chat or on social media). The text is English and Latin only, whatever
// the page language, because the built-in font has no Ethiopic letters; the page itself carries the translation.
export const OG_SIZE = { width: 1200, height: 630 }
export const OG_TYPE = 'image/png'

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

async function logoDataUri(): Promise<string | null> {
  try {
    const svg = await readFile(path.join(process.cwd(), 'public', 'brand', 'logo-white.svg'))
    return `data:image/svg+xml;base64,${svg.toString('base64')}`
  } catch {
    return null
  }
}

export type Card = { kicker?: string; title: string; subtitle?: string; tag?: string }

export async function ogCard({ kicker, title, subtitle, tag }: Card) {
  const logo = await logoDataUri()
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: '#16100b',
        color: '#f7f2eb',
        padding: '64px 72px',
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {logo ? (
          <img src={logo} alt="" height={84} style={{ height: 84 }} />
        ) : (
          <div style={{ fontSize: 36, fontWeight: 700 }}>Addis Exporter</div>
        )}
        {tag ? (
          <div
            style={{
              display: 'flex',
              border: '2px solid #e5b66e',
              color: '#e5b66e',
              borderRadius: 999,
              padding: '8px 22px',
              fontSize: 26,
            }}
          >
            {tag}
          </div>
        ) : null}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {kicker ? (
          <div
            style={{ display: 'flex', fontSize: 30, color: '#e5b66e', letterSpacing: 3, textTransform: 'uppercase' }}
          >
            {cut(kicker, 60)}
          </div>
        ) : null}
        <div style={{ display: 'flex', fontSize: title.length > 40 ? 64 : 84, lineHeight: 1.05, marginTop: 14 }}>
          {cut(title, 90)}
        </div>
        {subtitle ? (
          <div style={{ display: 'flex', fontSize: 34, color: 'rgba(244,241,234,0.85)', marginTop: 22 }}>
            {cut(subtitle, 120)}
          </div>
        ) : null}
      </div>
      <div style={{ display: 'flex', height: 8, width: 220, background: '#b3122e' }} />
    </div>,
    OG_SIZE,
  )
}

/**
 * The card as a plain response. ImageResponse marks its pictures cacheable for a year; lot and story pictures can change,
 * so these are cached for an hour at the edge and may be served stale for a day while a fresh one is made.
 */
export async function ogResponse(card: Card): Promise<Response> {
  const img = await ogCard(card)
  return new Response(img.body, {
    headers: {
      'Content-Type': OG_TYPE,
      'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
