import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BACKDROPS, PAGE_BACKDROP, PROCESS_PHOTO } from '@/lib/backdrops'
import { PAGES } from '@/lib/pages'

describe('page backdrops', () => {
  it('gives every page except the home page its own composition', () => {
    for (const p of PAGES.filter((x) => x.key !== 'home')) expect(PAGE_BACKDROP[p.key], p.key).toBeDefined()
  })
  it('never repeats a drawing on two pages', () => {
    const used = Object.values(PAGE_BACKDROP).map((b) => b.art)
    expect(new Set(used).size).toBe(used.length)
    for (const u of used) expect(BACKDROPS).toContain(u)
  })
  it('draws every style it lists, and lists every style it draws', () => {
    const used = new Set(Object.values(PAGE_BACKDROP).map((b) => b.art))
    for (const k of BACKDROPS) expect(used.has(k), `${k} is listed but no page uses it`).toBe(true)
  })
  it('only points at photographs that exist and stay small', () => {
    for (const [k, b] of Object.entries(PAGE_BACKDROP)) {
      if (!b.photo) continue
      const file = join(process.cwd(), 'public', 'media', `${b.photo}.webp`)
      expect(existsSync(file), k).toBe(true)
      expect(statSync(file).size, k).toBeLessThan(100_000)
    }
  })

  it('keeps the page and card tiles small enough to be free', () => {
    for (const t of ['tex-paper', 'tex-burlap']) {
      const file = join(process.cwd(), 'public', 'media', `${t}.webp`)
      expect(existsSync(file), t).toBe(true)
      expect(statSync(file).size, t).toBeLessThan(20_000)
    }
  })

  it('ships the home film, its poster, and both codecs', () => {
    for (const f of ['hero-loop.webm', 'hero-loop.mp4', 'hero-loop-poster.webp']) {
      const file = join(process.cwd(), 'public', 'media', f)
      expect(existsSync(file), f).toBe(true)
      expect(statSync(file).size, f).toBeLessThan(1_300_000)
    }
  })

  it('ships every film it names, with both codecs and a poster', () => {
    for (const b of Object.values(PAGE_BACKDROP)) {
      if (!b.video) continue
      for (const f of [`${b.video}.webm`, `${b.video}.mp4`, `${b.video}-poster.webp`]) {
        const file = join(process.cwd(), 'public', 'media', f)
        expect(existsSync(file), f).toBe(true)
        expect(statSync(file).size, f).toBeLessThan(1_300_000)
      }
      expect(b.videoBright, b.video).toBeDefined()
    }
  })

  it('gives every process a photograph the stylesheet can set', () => {
    const css = readFileSync(join(process.cwd(), 'src', 'app', '(site)', 'globals.css'), 'utf8')
    for (const [proc, photo] of Object.entries(PROCESS_PHOTO)) {
      expect(existsSync(join(process.cwd(), 'public', 'media', `${photo}.webp`)), proc).toBe(true)
      expect(css, proc).toContain(`.cp-${photo} {`)
    }
  })

  it('credits every photograph it uses', () => {
    const credits = readFileSync(join(process.cwd(), 'docs', 'PHOTO-CREDITS.md'), 'utf8')
    for (const [k, b] of Object.entries(PAGE_BACKDROP)) {
      if (!b.photo) continue
      expect(credits, k).toContain(`${b.photo}.webp`)
    }
  })

  it('dims each photograph by a step that exists in the stylesheet', () => {
    const css = readFileSync(join(process.cwd(), 'src', 'app', '(site)', 'globals.css'), 'utf8')
    for (const [k, b] of Object.entries(PAGE_BACKDROP)) {
      if (!b.photo) continue
      expect(b.bright, k).toBeDefined()
      expect(css, k).toContain(`.ph-${b.bright} {`)
    }
  })
})
