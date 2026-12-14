import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { routing } from '@/i18n/routing'
import { PAGES } from '@/lib/pages'
import { SITES } from '@/lib/sites'
import am from '../../messages/am.json'
import en from '../../messages/en.json'
import om from '../../messages/om.json'

type Tree = { [k: string]: string | Tree }
const keys = (t: Tree, p = ''): string[] =>
  Object.entries(t).flatMap(([k, v]) => (typeof v === 'string' ? [`${p}${k}`] : keys(v, `${p}${k}.`)))
const root = path.resolve(import.meta.dirname, '../..')

describe('routing', () => {
  it('serves English, Amharic and Afaan Oromoo with English as default', () => {
    expect(routing.locales).toEqual(['en', 'am', 'om'])
    expect(routing.defaultLocale).toBe('en')
  })
})

describe('page registry', () => {
  it('has a page file for every registered page', () => {
    for (const p of PAGES) {
      const file = path.join(root, 'src/app/(site)/[locale]', p.path === '/' ? '' : p.path, 'page.tsx')
      expect(existsSync(file), `${p.key} -> ${file}`).toBe(true)
    }
  })
  it('has unique paths', () => {
    expect(new Set(PAGES.map((p) => p.path)).size).toBe(PAGES.length)
  })
  it('has an English title, lead and nav label for every page', () => {
    const all = new Set(keys(en as Tree))
    for (const p of PAGES) {
      expect(all.has(`pages.${p.key}.title`), p.key).toBe(true)
      expect(all.has(`pages.${p.key}.lead`), p.key).toBe(true)
      expect(all.has(`nav.${p.key}`), p.key).toBe(true)
    }
  })
})

describe('translations', () => {
  it.each([
    ['am', am],
    ['om', om],
  ])('%s only uses keys that exist in English', (_l, m) => {
    const base = new Set(keys(en as Tree))
    expect(keys(m as Tree).filter((k) => !base.has(k))).toEqual([])
  })
  it('stores Amharic as real Ethiopic characters', () => {
    expect(/[ሀ-፿]/.test(am.pages.home.title)).toBe(true)
  })
})

describe('sites', () => {
  it('has six sites with unique slugs and an image on disk', () => {
    expect(SITES).toHaveLength(6)
    expect(new Set(SITES.map((s) => s.slug)).size).toBe(6)
    for (const s of SITES) expect(existsSync(path.join(root, 'public/media', `${s.image}.webp`)), s.slug).toBe(true)
  })
})
