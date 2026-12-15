import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { toPublicLot } from '../../src/lib/public-lot'
import { allow } from '../../src/lib/rate-limit'
import { buildSpecSheet, latin } from '../../src/lib/spec-pdf'

const lot = toPublicLot({
  id: 1,
  lotId: 'TKM-AK-N-01',
  name: 'Natural',
  process: 'Natural',
  score: 87.25,
  isTokuma: true,
  notes: [{ note: 'Blueberry' }],
  flavourProfile: { acidity: 7, sweetness: 8.5, body: 7, florals: 7.5, fruit: 9, finish: 8 },
})

describe('spec sheet PDF', () => {
  it('builds one A4 page with the lot id in the title', async () => {
    const bytes = await buildSpecSheet(lot, new Date('2026-12-15T00:00:00Z'))
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe('%PDF-')
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(1)
    expect(doc.getTitle()).toContain('TKM-AK-N-01')
  })
  it('does not crash on Ethiopic or other text the standard fonts cannot hold', async () => {
    const amharic = toPublicLot({
      id: 2,
      lotId: 'ATM-G1-W-01',
      name: 'ቡና Coffee',
      process: 'Washed',
      notes: [{ note: 'ሻይ' }],
    })
    const bytes = await buildSpecSheet(amharic)
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1)
    expect(latin('ቡና x')).toBe('?? x')
    expect(latin('Set by producer · price – on request')).toBe('Set by producer · price – on request')
  })
  it('wraps a very long note onto more lines without leaving the page', async () => {
    const long = toPublicLot({
      id: 3,
      lotId: 'LONG-1-X',
      name: 'Long',
      process: 'Natural',
      notes: [{ note: 'word '.repeat(120) }],
    })
    expect((await PDFDocument.load(await buildSpecSheet(long))).getPageCount()).toBe(1)
  })
})

describe('rate limit', () => {
  it('allows N per window, then refuses, then recovers', () => {
    const t0 = 1_000_000
    for (let i = 0; i < 5; i++) expect(allow('k', 5, 60_000, t0 + i)).toBe(true)
    expect(allow('k', 5, 60_000, t0 + 10)).toBe(false)
    expect(allow('other', 5, 60_000, t0 + 10)).toBe(true)
    expect(allow('k', 5, 60_000, t0 + 61_000)).toBe(true)
  })
})
