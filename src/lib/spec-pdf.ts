import { PDFDocument, type PDFFont, rgb, StandardFonts } from 'pdf-lib'
import { FLAVOUR_AXES, PRODUCER_SET_PRICE } from './constants'
import { CONTACT } from './contact'
import type { PublicLot } from './offer'

// Standard PDF fonts hold Latin text only. The spec sheet is therefore English; anything else is replaced, never crashes.
const EXTRA = new Set([0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2026]) // dashes, quotes, bullet, ellipsis
const encodable = (c: number) => (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || EXTRA.has(c)
export const latin = (s: string) => Array.from(s, (ch) => (encodable(ch.codePointAt(0) ?? 0) ? ch : '?')).join('')

const CANOPY = rgb(0.047, 0.149, 0.129)
const GOLD = rgb(0.85, 0.71, 0.43)
const INK = rgb(0.1, 0.1, 0.1)
const MUTED = rgb(0.4, 0.4, 0.4)

function wrap(text: string, font: PDFFont, size: number, max: number): string[] {
  const out: string[] = []
  let line = ''
  for (const w of latin(text).split(/\s+/)) {
    const next = line ? `${line} ${w}` : w
    if (font.widthOfTextAtSize(next, size) > max && line) {
      out.push(line)
      line = w
    } else line = next
  }
  if (line) out.push(line)
  return out
}

const PROCESS_NOTE = 'Illustrative sample data. Not an offer. [PLACEHOLDER - client to approve wording]'

export async function buildSpecSheet(lot: PublicLot, now = new Date()): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.setTitle(`Spec sheet ${lot.lotId}`)
  pdf.setAuthor('Addis Exporter')
  pdf.setProducer('Addis Exporter website')
  pdf.setCreationDate(now)
  const page = pdf.addPage([595.28, 841.89]) // A4
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const reg = await pdf.embedFont(StandardFonts.Helvetica)
  const W = 595.28
  const M = 48

  page.drawRectangle({ x: 0, y: 841.89 - 96, width: W, height: 96, color: CANOPY })
  page.drawText('ADDIS EXPORTER', { x: M, y: 841.89 - 42, size: 11, font: bold, color: GOLD })
  page.drawText('Lot spec sheet', { x: M, y: 841.89 - 70, size: 22, font: bold, color: rgb(1, 1, 1) })
  page.drawText(latin(lot.lotId), {
    x: W - M - bold.widthOfTextAtSize(latin(lot.lotId), 14),
    y: 841.89 - 66,
    size: 14,
    font: bold,
    color: GOLD,
  })

  let y = 841.89 - 132
  page.drawText(latin(`${lot.name} - ${lot.process}`), { x: M, y, size: 20, font: bold, color: INK })
  y -= 22
  if (lot.illustrative) {
    page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 24, color: rgb(0.97, 0.91, 0.78) })
    page.drawText(latin(PROCESS_NOTE), { x: M + 8, y: y + 2, size: 9.5, font: reg, color: rgb(0.24, 0.18, 0.05) })
    y -= 34
  }

  const priceLine = lot.isTokuma || lot.pricing === 'set-by-producer' ? PRODUCER_SET_PRICE : 'Price on request'
  const exporter = { producer: 'The producer', 'addis-exporter': 'Addis Exporter', 'to-verify': 'To verify' }[
    lot.exporterOfRecord
  ]
  const rows: [string, string][] = [
    ['Cupping score', lot.score != null ? String(lot.score) : '-'],
    ['Grade', lot.grade ?? '-'],
    ['Status', lot.status],
    ['Site', lot.siteName ?? '-'],
    [
      'Producer',
      lot.isTokuma
        ? lot.producerName
          ? `Tokuma Coffee Farmers, ${lot.producerName}`
          : 'Tokuma Coffee Farmers'
        : (lot.producerName ?? '-'),
    ],
    ['Exporter of record', exporter],
    ['Price', priceLine],
    ['Elevation', lot.elevation && lot.elevation !== 'To verify' ? lot.elevation : 'To verify'],
    ['Harvest', lot.harvest ?? '-'],
    ['Moisture', lot.moisture != null ? `${lot.moisture} %` : '-'],
    ['Water activity', lot.waterActivity != null ? String(lot.waterActivity) : '-'],
    ['Bags available', lot.bags != null ? String(lot.bags) : '-'],
    ['Packing', lot.bagType ?? '-'],
    ['Tasting notes', lot.notes.length ? lot.notes.join(', ') : '-'],
  ]
  for (const [label, value] of rows) {
    page.drawText(latin(label), { x: M, y, size: 10.5, font: reg, color: MUTED })
    const lines = wrap(value, bold, 11, W - 2 * M - 150)
    for (const [i, ln] of lines.entries())
      page.drawText(ln, { x: M + 150, y: y - i * 14, size: 11, font: bold, color: INK })
    y -= Math.max(1, lines.length) * 14 + 8
    page.drawLine({
      start: { x: M, y: y + 9 },
      end: { x: W - M, y: y + 9 },
      thickness: 0.4,
      color: rgb(0.85, 0.85, 0.85),
    })
  }

  if (FLAVOUR_AXES.some((a) => lot.flavour[a] != null)) {
    y -= 10
    page.drawText('Flavour profile (0 to 10)', { x: M, y, size: 12, font: bold, color: INK })
    y -= 18
    for (const a of FLAVOUR_AXES) {
      const v = lot.flavour[a]
      page.drawText(a[0].toUpperCase() + a.slice(1), { x: M, y, size: 10, font: reg, color: MUTED })
      page.drawRectangle({ x: M + 90, y: y - 2, width: 260, height: 9, color: rgb(0.92, 0.92, 0.92) })
      if (v != null)
        page.drawRectangle({ x: M + 90, y: y - 2, width: 26 * Math.min(10, Math.max(0, v)), height: 9, color: GOLD })
      page.drawText(v != null ? String(v) : '-', { x: M + 360, y, size: 10, font: bold, color: INK })
      y -= 16
    }
  }

  const foot = latin(`Addis Exporter, ${CONTACT.address}  |  ${CONTACT.email}  |  ${CONTACT.phone}`)
  page.drawText(foot, { x: M, y: 40, size: 9, font: reg, color: MUTED })
  page.drawText(`Generated ${now.toISOString().slice(0, 10)}`, { x: M, y: 28, size: 8, font: reg, color: MUTED })
  return pdf.save()
}
