import { describe, expect, it } from 'vitest'
import { buildWhere, filtersToQuery, parseCompare, parseFilters, priceLine, sortKey } from '../../src/lib/offer'
import { toPublicLot } from '../../src/lib/public-lot'

describe('offer filters in the URL', () => {
  it('reads comma lists (shared links) and repeated keys (plain HTML forms) the same way', () => {
    expect(parseFilters({ process: 'Natural,Washed' }).process).toEqual(['Natural', 'Washed'])
    expect(parseFilters({ process: ['Natural', 'Honey'] }).process).toEqual(['Natural', 'Honey'])
  })
  it('ignores values it does not know instead of failing', () => {
    const f = parseFilters({
      process: 'Natural,Bogus',
      status: 'sold,x',
      minScore: 'abc',
      sort: 'drop table',
      sampleOnly: 'yes',
    })
    expect(f.process).toEqual(['Natural'])
    expect(f.status).toEqual(['sold'])
    expect(f.minScore).toBeUndefined()
    expect(f.sort).toBe('score')
    expect(f.sampleOnly).toBe(false)
  })
  it('rejects a score outside 0-100', () => {
    expect(parseFilters({ minScore: '250' }).minScore).toBeUndefined()
    expect(parseFilters({ minScore: '-3' }).minScore).toBeUndefined()
  })
  it('round-trips through the address', () => {
    const f = parseFilters({ process: 'Washed', minScore: '86', tokuma: '1', sort: 'name' })
    expect(parseFilters(Object.fromEntries(new URLSearchParams(filtersToQuery(f))))).toEqual(f)
  })
  it('an empty address gives the default list: no filters, best score first', () => {
    const f = parseFilters({})
    expect(filtersToQuery(f)).toBe('')
    expect(sortKey(f)).toBe('-score')
  })
  it('always asks only for published lots', () => {
    expect(buildWhere(parseFilters({})).and[0]).toEqual({ published: { equals: true } })
    expect(buildWhere(parseFilters({ minScore: '86', sampleOnly: '1' })).and).toHaveLength(3)
  })
})

describe('compare list', () => {
  it('keeps at most three distinct, well-formed lot ids', () => {
    expect(parseCompare('A-1-1,A-1-2,A-1-2,A-1-3,A-1-4')).toEqual(['A-1-1', 'A-1-2', 'A-1-3'])
    expect(parseCompare(['AB-1', '<script>', 'x'])).toEqual(['AB-1'])
    expect(parseCompare(undefined)).toEqual([])
  })
})

describe('price rule', () => {
  it('Tokuma lots are always priced by the producer', () => {
    expect(priceLine({ isTokuma: true, pricing: 'on-request' }, 'Price on request')).toBe(
      'Set by producer · price on request',
    )
    expect(priceLine({ isTokuma: false, pricing: 'on-request' }, 'Price on request')).toBe('Price on request')
  })
})

describe('public lot shape', () => {
  const base = { id: 1, lotId: 'TKM-AK-N-01', process: 'Natural', published: true }
  it('forces producer as exporter of record and producer pricing on Tokuma lots', () => {
    const l = toPublicLot({ ...base, isTokuma: true, exporterOfRecord: 'addis-exporter', pricing: 'on-request' })
    expect(l.exporterOfRecord).toBe('producer')
    expect(l.pricing).toBe('set-by-producer')
  })
  it('shows a producer name only when the producer record was readable', () => {
    expect(toPublicLot({ ...base, producer: 7 }).producerName).toBeNull()
    expect(toPublicLot({ ...base, producer: { name: 'Abrar Keno' } }).producerName).toBe('Abrar Keno')
  })
  it('carries no EUDR polygon and no internal fields', () => {
    const l = toPublicLot({ ...base, eudrPolygon: { type: 'Polygon' }, signOffStatus: 'approved' } as never)
    expect(Object.keys(l)).not.toContain('eudrPolygon')
    expect(Object.keys(l)).not.toContain('signOffStatus')
  })
  it('marks a lot illustrative unless it was switched off on purpose', () => {
    expect(toPublicLot(base).illustrative).toBe(true)
    expect(toPublicLot({ ...base, illustrative: false }).illustrative).toBe(false)
  })
})
