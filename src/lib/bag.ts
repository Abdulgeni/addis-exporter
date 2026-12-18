import { z } from '@/lib/zod'

// The jute bag designer. The Mill prints jute bags in up to four colours (from the existing site), so the design has
// three text/ink choices plus the logo's own colours. The ink names and the liner list are a starting point.
// [PLACEHOLDER — client to confirm the inks, bag sizes and liner options The Mill really offers]

export const INKS = [
  { key: 'black', name: 'Black', hex: '#1b1b1b' },
  { key: 'canopy', name: 'Forest green', hex: '#0c2621' },
  { key: 'cherry', name: 'Cherry red', hex: '#b3122e' },
  { key: 'gold', name: 'Gold', hex: '#a8812f' },
  { key: 'white', name: 'White', hex: '#f6f1e7' },
  { key: 'blue', name: 'Deep blue', hex: '#17375e' },
] as const
export type InkKey = (typeof INKS)[number]['key']
const INK_KEYS = INKS.map((i) => i.key) as [InkKey, ...InkKey[]]
const hexOf = (k: InkKey) => INKS.find((i) => i.key === k)?.hex ?? '#1b1b1b'

export const LINERS = ['none', 'ecotact'] as const
export type Liner = (typeof LINERS)[number]

const SEPARATORS = [0x2028, 0x2029].map((c) => String.fromCharCode(c))
const oneLineOnly = (s: string) => !/[\r\n]/.test(s) && !SEPARATORS.some((c) => s.includes(c))
const line = (max: number) => z.string().trim().max(max).refine(oneLineOnly, 'One line only.')
const mark = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .regex(/^[A-Za-z0-9 ./-]*$/, 'Letters, digits, space, dot, slash and dash only.')

export const BagDesignSchema = z.object({
  quantity: z.number().int().min(1).max(10_000_000),
  liner: z.enum(LINERS),
  brandLine: line(40),
  originLine: line(40),
  icoCountry: mark(6),
  icoExporter: mark(12),
  icoLot: mark(12),
  textInk: z.enum(INK_KEYS),
  bandInk: z.enum(INK_KEYS),
  markInk: z.enum(INK_KEYS),
  logoScale: z.number().int().min(10).max(100),
  logoX: z.number().int().min(0).max(100),
  logoY: z.number().int().min(0).max(100),
  hasLogo: z.boolean(),
})
export type BagDesign = z.infer<typeof BagDesignSchema>

export const DEFAULT_DESIGN: BagDesign = {
  quantity: 500,
  liner: 'none',
  brandLine: '',
  originLine: 'Ethiopia',
  icoCountry: '',
  icoExporter: '',
  icoLot: '',
  textInk: 'black',
  bandInk: 'canopy',
  markInk: 'black',
  logoScale: 55,
  logoX: 50,
  logoY: 35,
  hasLogo: false,
}

const xml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

/** The ICO mark line exactly as it prints: the parts the buyer filled in, in order. */
export const icoText = (d: Pick<BagDesign, 'icoCountry' | 'icoExporter' | 'icoLot'>) =>
  [d.icoCountry, d.icoExporter, d.icoLot].filter(Boolean).join(' / ')

/** A font size that keeps a line inside the print area whatever its length. */
const fontFit = (text: string, max: number, width: number) =>
  Math.max(10, Math.min(max, width / Math.max(1, text.length * 0.58)))

export const BAG_W = 600
export const BAG_H = 800

/**
 * The bag front as an SVG picture. Pure and deterministic. Every colour comes from the ink list (never from input),
 * every piece of text is escaped, and the only outside picture allowed is the buyer's own logo as a data: URL.
 */
export function renderBagSvg(design: BagDesign, logoHref?: string | null): string {
  const d = design
  const ink = hexOf(d.textInk)
  const band = hexOf(d.bandInk)
  const markInk = hexOf(d.markInk)
  const box = 3.2 * d.logoScale
  const lx = 60 + (d.logoX / 100) * (480 - box)
  const ly = 100 + (d.logoY / 100) * (400 - box)
  const safeLogo =
    logoHref && /^data:image\/(png|jpeg|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(logoHref) ? logoHref : null
  const brand = d.brandLine || 'Your brand'
  const origin = d.originLine
  const ico = icoText(d)
  const logo = safeLogo
    ? `<image href="${safeLogo}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${box.toFixed(1)}" height="${box.toFixed(1)}" preserveAspectRatio="xMidYMid meet"/>`
    : `<rect x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${box.toFixed(1)}" height="${box.toFixed(1)}" rx="10" fill="none" stroke="${ink}" stroke-width="2" stroke-dasharray="8 6" opacity=".55"/><text x="${(lx + box / 2).toFixed(1)}" y="${(ly + box / 2).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="${Math.max(10, box / 9).toFixed(1)}" fill="${ink}" opacity=".6">Your logo</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BAG_W} ${BAG_H}" width="${BAG_W}" height="${BAG_H}">
<title>Printed jute bag, front view</title>
<defs>
<pattern id="weave" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#c9a66b"/><path d="M0 1H6M0 4H6" stroke="#b58f52" stroke-width="1.2" opacity=".7"/><path d="M1 0V6M4 0V6" stroke="#dcbf8a" stroke-width="1" opacity=".6"/></pattern>
<linearGradient id="shade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".12" stop-color="#000" stop-opacity="0"/><stop offset=".88" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<linearGradient id="fold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".08" stop-color="#000" stop-opacity="0"/><stop offset=".95" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
<pattern id="speck" width="47" height="53" patternUnits="userSpaceOnUse"><g fill="#000" opacity=".12"><circle cx="5" cy="7" r="1"/><circle cx="19" cy="31" r="1.2"/><circle cx="33" cy="12" r=".9"/><circle cx="41" cy="44" r="1.1"/><circle cx="12" cy="48" r=".8"/><circle cx="27" cy="22" r=".7"/></g></pattern>
<clipPath id="bag"><path d="M28 24 Q300 6 572 24 L584 780 Q300 796 16 780 Z"/></clipPath>
</defs>
<rect width="${BAG_W}" height="${BAG_H}" fill="#f3ece2"/>
<ellipse cx="300" cy="786" rx="270" ry="10" fill="#000" opacity=".16"/>
<g clip-path="url(#bag)">
<rect width="${BAG_W}" height="${BAG_H}" fill="url(#weave)"/>
<rect width="${BAG_W}" height="${BAG_H}" fill="url(#speck)"/>
<rect width="${BAG_W}" height="64" fill="${band}" opacity=".92"/>
<path d="M0 64H${BAG_W}" stroke="#000" stroke-opacity=".25" stroke-width="2"/>
<path d="M22 78H578" stroke="#6b5530" stroke-width="2" stroke-dasharray="9 7" opacity=".7"/>
${logo}
<text x="300" y="590" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="${fontFit(brand, 40, 460).toFixed(1)}" fill="${ink}">${xml(brand)}</text>
<text x="300" y="630" text-anchor="middle" font-family="Georgia, serif" font-size="${fontFit(origin, 24, 460).toFixed(1)}" letter-spacing="3" fill="${ink}" opacity=".9">${xml(origin.toUpperCase())}</text>
<rect x="150" y="676" width="300" height="64" rx="4" fill="none" stroke="${markInk}" stroke-width="2.5"/>
<text x="300" y="697" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" letter-spacing="3" fill="${markInk}">ICO MARK</text>
<text x="300" y="725" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${fontFit(ico || '-', 24, 280).toFixed(1)}" fill="${markInk}">${xml(ico || '-')}</text>
<rect width="${BAG_W}" height="${BAG_H}" fill="url(#shade)"/>
<rect width="${BAG_W}" height="${BAG_H}" fill="url(#fold)"/>
</g>
<path d="M28 24 Q300 6 572 24 L584 780 Q300 796 16 780 Z" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/>
</svg>`
}

/** A short plain-text summary of a design, for emails and the quote request. */
export function describeDesign(d: BagDesign): string[] {
  const inkName = (k: InkKey) => INKS.find((i) => i.key === k)?.name ?? k
  return [
    `Quantity: ${d.quantity}`,
    `Liner: ${d.liner === 'ecotact' ? 'Ecotact hermetic liner' : 'No liner'}`,
    `Brand line: ${d.brandLine || '-'}`,
    `Origin line: ${d.originLine || '-'}`,
    `ICO mark: ${icoText(d) || '-'}`,
    `Inks: text ${inkName(d.textInk)}, top band ${inkName(d.bandInk)}, ICO box ${inkName(d.markInk)}`,
    `Logo: ${d.hasLogo ? `yes, size ${d.logoScale}%, position ${d.logoX}% across and ${d.logoY}% down` : 'not supplied'}`,
  ]
}
