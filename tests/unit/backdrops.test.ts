import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BACKDROPS, PAGE_BACKDROP, PAGE_PHOTO } from '@/lib/backdrops'
import { PAGES } from '@/lib/pages'

describe('page backdrops', () => {
  it('gives every page except the home page its own drawing', () => {
    const keys = PAGES.filter((p) => p.key !== 'home').map((p) => p.key)
    for (const k of keys) expect(PAGE_BACKDROP[k], k).toBeDefined()
  })
  it('never repeats a drawing on two pages', () => {
    const used = Object.values(PAGE_BACKDROP)
    expect(new Set(used).size).toBe(used.length)
    for (const u of used) expect(BACKDROPS).toContain(u)
  })
  it('only points at photos that exist and stay small', async () => {
    const { statSync } = await import('node:fs')
    for (const [k, name] of Object.entries(PAGE_PHOTO)) {
      const file = join(process.cwd(), 'public', 'media', `${name}.webp`)
      expect(existsSync(file), k).toBe(true)
      expect(statSync(file).size, k).toBeLessThan(120_000)
    }
  })
})
