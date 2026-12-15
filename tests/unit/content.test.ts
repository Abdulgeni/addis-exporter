import { describe, expect, it } from 'vitest'
import en from '../../messages/en.json'
import { CONTACT } from '../../src/lib/contact'
import { FILM, PHOTO, type Photo } from '../../src/lib/media'

describe('contact details', () => {
  it('uses the one phone number the client chose, and the shared mailbox', () => {
    expect(CONTACT.phone).toBe('+251 90 334 0405')
    expect(CONTACT.phoneHref).toBe('tel:+251903340405')
    expect(CONTACT.email).toBe('coffee@addisexporter.com')
  })
  it('phone link and display number agree', () => {
    expect(CONTACT.phoneHref.replace('tel:', '')).toBe(CONTACT.phone.replace(/\s/g, ''))
  })
})

describe('home film', () => {
  const chapters = en.film.chapters as { kicker: string; title: string; text: string }[]
  it('has one set of copy per photo chapter, in the same order', () => {
    expect(chapters).toHaveLength(FILM.length)
    expect(FILM.map((f) => f.id)).toEqual(['origin', 'harvest', 'drying', 'mill', 'sampler', 'sea', 'cup'])
  })
  it('every chapter has copy, alt text and sizes', () => {
    for (const [i, f] of FILM.entries()) {
      expect(chapters[i].title.trim().length).toBeGreaterThan(0)
      // The sea chapter's photo is a plain ocean backdrop; the chapter's meaning is in its caption and the video.
      if (f.id !== 'sea') expect(f.alt.length).toBeGreaterThan(10)
      expect(f.w).toBeGreaterThan(0)
      expect(f.h).toBeGreaterThan(0)
    }
  })
  it('every photo in the catalog has alt text', () => {
    for (const p of Object.values(PHOTO)) expect(p.alt.length).toBeGreaterThan(10)
  })
})

describe('legal flags', () => {
  it('does not claim a prototype build in the live footer', () => {
    expect(en.footer.rights).not.toMatch(/prototype/i)
  })
})

describe('photo sizes', () => {
  it('declared width and height match the real files, so the browser reserves the right space', async () => {
    const { default: sharp } = await import('sharp')
    const path = await import('node:path')
    const root = path.resolve(import.meta.dirname, '../../public')
    const entries: { src: string; w: number; h: number }[] = []
    const all: Photo[] = [...Object.values(PHOTO), ...FILM]
    for (const p of all) {
      entries.push({ src: p.src, w: p.w, h: p.h })
      if (p.srcSmall && p.wSmall && p.hSmall) entries.push({ src: p.srcSmall, w: p.wSmall, h: p.hSmall })
    }
    for (const e of entries) {
      const m = await sharp(path.join(root, e.src)).metadata()
      expect({ src: e.src, w: m.width, h: m.height }).toEqual({ src: e.src, w: e.w, h: e.h })
    }
  })
})
