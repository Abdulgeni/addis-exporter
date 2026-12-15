import { XMLParser, XMLValidator } from 'fast-xml-parser'
import sharp from 'sharp'

// Everything a visitor uploads is untrusted. Nothing is stored as sent:
//  1. the kind is decided from the file's own bytes, never from its name or the browser's label;
//  2. an SVG is checked against an allow-list, and even then it is stored only as a PNG picture;
//  3. every picture is decoded and written out again, which drops hidden metadata and anything that is not pixels.

export const MAX_FILE_BYTES = 3_000_000
export const MAX_TOTAL_BYTES = 4_000_000 // Vercel functions accept request bodies up to 4.5 MB
export const MAX_FILES = 3
export const MAX_SIDE_PX = 2400
export const MAX_INPUT_PIXELS = 40_000_000

export type FileKind = 'png' | 'jpeg' | 'svg'

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const startsWith = (b: Uint8Array, sig: number[]) => sig.every((v, i) => b[i] === v)

/** What the bytes are. Returns null for anything that is not a PNG, a JPEG or an SVG. */
export function sniff(buf: Uint8Array): FileKind | null {
  if (buf.length < 12) return null
  if (startsWith(buf, PNG)) return 'png'
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg'
  const head = Buffer.from(buf.subarray(0, 4096)).toString('utf8').replace(/^﻿/, '')
  // An SVG may start with an XML prolog, comments and a plain DOCTYPE before the <svg element.
  const body = head
    .replace(/^\s+/, '')
    .replace(/^<\?xml[^>]*\?>\s*/i, '')
    .replace(/^(<!--[\s\S]*?-->\s*)+/, '')
    .replace(/^<!DOCTYPE[^>[]*>\s*/i, '')
    .replace(/^(<!--[\s\S]*?-->\s*)+/, '')
  return /^<svg[\s>]/i.test(body) ? 'svg' : null
}

// --- SVG allow-list -------------------------------------------------------------------------------------------

const ALLOWED_ELEMENTS = new Set([
  'svg',
  'g',
  'defs',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'title',
  'desc',
  'linearGradient',
  'radialGradient',
  'stop',
  'clipPath',
  'mask',
  'pattern',
  'symbol',
  'style',
  'use',
])
const NAMESPACES = new Set(['http://www.w3.org/2000/svg', 'http://www.w3.org/1999/xlink'])
const MAX_SVG_CHARS = 2_000_000
const MAX_DEPTH = 40
const MAX_NODES = 20_000

export type Check = { ok: true } | { ok: false; reason: string }
const no = (reason: string): Check => ({ ok: false, reason })

/** CSS inside <style> or a style="" attribute: no imports, fonts, scripts, or links to anything outside the file. */
export function cssIsSafe(css: string): boolean {
  const c = css.replace(/\/\*[\s\S]*?\*\//g, '')
  if (/@import|@font-face|expression\s*\(|javascript:|behavior\s*:|-moz-binding|\\/i.test(c)) return false
  for (const m of c.matchAll(/url\s*\(\s*(['"]?)([^'")]*)\1\s*\)/gi)) if (!m[2].trim().startsWith('#')) return false
  // any "url(" that the pattern above did not fully account for is refused
  return (c.match(/url\s*\(/gi) ?? []).length === (c.match(/url\s*\(\s*(['"]?)[^'")]*\1\s*\)/gi) ?? []).length
}

const stripControl = (s: string) => {
  let out = ''
  for (const ch of s) {
    const c = ch.codePointAt(0) ?? 0
    if (c > 32 && c !== 127) out += ch
  }
  return out.toLowerCase()
}

type Node = Record<string, unknown>

function attrProblem(name: string, value: string): string | null {
  const n = name.replace(/^@_/, '')
  const lower = n.toLowerCase()
  if (lower.startsWith('on')) return `event handler "${n}"`
  const v = stripControl(value)
  if (lower === 'href' || lower === 'xlink:href') return value.trim().startsWith('#') ? null : `link in "${n}"`
  if (lower === 'style') return cssIsSafe(value) ? null : 'unsafe style'
  if (lower === 'xmlns' || lower.startsWith('xmlns:')) return NAMESPACES.has(value.trim()) ? null : 'unknown namespace'
  if (v.includes('javascript:') || v.includes('data:') || v.includes('vbscript:')) return `script-like value in "${n}"`
  if (/url\(/i.test(value) && !cssIsSafe(value)) return `external reference in "${n}"`
  return null
}

function walk(nodes: Node[], depth: number, count: { n: number }): Check {
  if (depth > MAX_DEPTH) return no('The drawing is nested too deeply.')
  for (const node of nodes) {
    for (const key of Object.keys(node)) {
      if (key === ':@') {
        for (const [a, val] of Object.entries(node[':@'] as Record<string, unknown>)) {
          const p = attrProblem(a, String(val))
          if (p) return no(`Not allowed: ${p}.`)
        }
        continue
      }
      if (key === '#text') continue
      if (key === '#comment') continue
      if (!ALLOWED_ELEMENTS.has(key)) return no(`Not allowed: <${key.slice(0, 30)}> element.`)
      if (++count.n > MAX_NODES) return no('The drawing is too complex.')
      const inner = node[key]
      if (key === 'style' && Array.isArray(inner)) {
        const css = (inner as Node[]).map((x) => String(x['#text'] ?? '')).join(' ')
        if (!cssIsSafe(css)) return no('Not allowed: unsafe style.')
      }
      if (Array.isArray(inner)) {
        const r = walk(inner as Node[], depth + 1, count)
        if (!r.ok) return r
      }
    }
  }
  return { ok: true }
}

/** Accepts only plain drawings: shapes, paths, gradients, text and simple styles. Everything else is refused. */
export function checkSvg(text: string): Check {
  if (text.length > MAX_SVG_CHARS) return no('The SVG file is too large.')
  if (/<!ENTITY|<!DOCTYPE[^>]*\[/i.test(text)) return no('Not allowed: entity declarations.')
  if (/<\?(?!xml\s)/i.test(text)) return no('Not allowed: processing instructions.')
  // The parser itself is forgiving, so well-formedness is checked first.
  if (XMLValidator.validate(text) !== true) return no('The SVG could not be read.')
  let tree: Node[]
  try {
    tree = new XMLParser({
      preserveOrder: true,
      ignoreAttributes: false,
      attributeNamePrefix: '',
      processEntities: false,
      htmlEntities: false,
      ignoreDeclaration: true,
      ignorePiTags: true,
      allowBooleanAttributes: false,
      commentPropName: '#comment',
      cdataPropName: '#text',
    }).parse(text) as Node[]
  } catch {
    return no('The SVG could not be read.')
  }
  const roots = tree.filter((n) => !('#comment' in n) && !('#text' in n))
  if (roots.length !== 1 || !('svg' in roots[0])) return no('The file is not a single SVG drawing.')
  return walk(tree, 0, { n: 0 })
}

// --- pictures -------------------------------------------------------------------------------------------------

export type Cleaned = {
  data: Buffer
  mime: 'image/png' | 'image/jpeg'
  ext: 'png' | 'jpg'
  width: number
  height: number
}
export type Cleaning = { ok: true; file: Cleaned; source: FileKind } | { ok: false; reason: string }

/** Decode and re-encode. The result is new pixels in a new file: no metadata, no scripts, a bounded size. */
export async function cleanUpload(buf: Buffer): Promise<Cleaning> {
  if (buf.length === 0) return { ok: false, reason: 'The file is empty.' }
  if (buf.length > MAX_FILE_BYTES) return { ok: false, reason: 'The file is larger than 3 MB.' }
  const kind = sniff(buf)
  if (!kind) return { ok: false, reason: 'Only PNG, JPEG and SVG pictures are accepted.' }
  if (kind === 'svg') {
    const c = checkSvg(buf.toString('utf8'))
    if (!c.ok) return { ok: false, reason: c.reason }
  }
  try {
    const base = sharp(buf, {
      limitInputPixels: MAX_INPUT_PIXELS,
      failOn: 'error',
      ...(kind === 'svg' ? { density: 150 } : {}),
    })
      .rotate()
      .resize({ width: MAX_SIDE_PX, height: MAX_SIDE_PX, fit: 'inside', withoutEnlargement: kind !== 'svg' })
    const out =
      kind === 'jpeg'
        ? await base.jpeg({ quality: 88, mozjpeg: true }).toBuffer({ resolveWithObject: true })
        : await base.png({ compressionLevel: 9 }).toBuffer({ resolveWithObject: true })
    return {
      ok: true,
      source: kind,
      file: {
        data: out.data,
        mime: kind === 'jpeg' ? 'image/jpeg' : 'image/png',
        ext: kind === 'jpeg' ? 'jpg' : 'png',
        width: out.info.width,
        height: out.info.height,
      },
    }
  } catch {
    return { ok: false, reason: 'The picture could not be read. Please export it again as PNG or JPEG.' }
  }
}
