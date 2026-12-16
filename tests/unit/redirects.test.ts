import { describe, expect, it } from 'vitest'
import { PAGES } from '@/lib/pages'
import { LEGACY_REDIRECTS } from '@/lib/redirects'

const known = new Set(['en', 'am', 'om'].flatMap((l) => PAGES.map((p) => `/${l}${p.path === '/' ? '' : p.path}`)))

describe('old WordPress addresses', () => {
  it('each point at a page that exists', () => {
    for (const r of LEGACY_REDIRECTS) expect(known.has(r.to), `${r.from} -> ${r.to}`).toBe(true)
  })
  it('start with a slash, have no trailing slash and appear once', () => {
    const froms = LEGACY_REDIRECTS.map((r) => r.from)
    for (const f of froms) expect(f).toMatch(/^\/[^/].*[^/]$/)
    expect(new Set(froms).size).toBe(froms.length)
  })
})
