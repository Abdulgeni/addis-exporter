import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { checkSvg, cleanUpload, cssIsSafe, MAX_FILE_BYTES, sniff } from '@/lib/upload-check'

const png = (w = 40, h = 30) =>
  sharp({ create: { width: w, height: h, channels: 3, background: '#2d6a4f' } })
    .png()
    .toBuffer()
const jpg = (w = 40, h = 30) =>
  sharp({ create: { width: w, height: h, channels: 3, background: '#c1121f' } })
    .jpeg()
    .toBuffer()

const GOOD = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#d4a373"/><circle cx="50" cy="50" r="30" fill="#2d6a4f"/></svg>`
const wrap = (inner: string, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${inner}</svg>`

describe('what a file really is', () => {
  it('reads the bytes, not the name', async () => {
    expect(sniff(await png())).toBe('png')
    expect(sniff(await jpg())).toBe('jpeg')
    expect(sniff(Buffer.from(GOOD))).toBe('svg')
    expect(sniff(Buffer.from(`<?xml version="1.0"?>\n<!-- made by a tool -->\n${GOOD}`))).toBe('svg')
    expect(sniff(Buffer.from(`﻿${GOOD}`))).toBe('svg')
  })
  it('refuses everything else, including disguises', () => {
    expect(sniff(Buffer.from('%PDF-1.7 \n1 0 obj << /JS (app.alert(1)) >>'))).toBeNull()
    expect(sniff(Buffer.from('<html><script>alert(1)</script></html>'))).toBeNull()
    expect(sniff(Buffer.from('MZ\u0090\u0000\u0003\u0000\u0000\u0000\u0004\u0000\u0000\u0000'))).toBeNull()
    expect(sniff(Buffer.from('#!/bin/sh\nrm -rf /\n'))).toBeNull()
    expect(sniff(Buffer.from('GIF89a'))).toBeNull()
    expect(sniff(Buffer.alloc(0))).toBeNull()
  })
})

describe('SVG allow-list', () => {
  it('accepts a plain drawing', () => {
    expect(checkSvg(GOOD)).toEqual({ ok: true })
  })

  it('accepts what a design tool typically writes: prolog, plain DOCTYPE, classes in a CDATA style, #links', () => {
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10">
<defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
<style type="text/css"><![CDATA[ .a{fill:url(#g);stroke:#111;} ]]></style></defs>
<path class="a" d="M0 0L10 10"/><use xlink:href="#p"/><text x="1" y="5">Addis</text></svg>`
    expect(checkSvg(svg)).toEqual({ ok: true })
  })

  const bad: [string, string][] = [
    ['a script element', wrap('<script>alert(1)</script>')],
    [
      'a script with a namespace trick',
      wrap('<svg:script xmlns:svg="http://www.w3.org/2000/svg">alert(1)</svg:script>'),
    ],
    ['an onload handler', wrap('<rect width="1" height="1"/>', 'onload="alert(1)"')],
    ['a mixed-case handler', wrap('<rect width="1" height="1" OnClick="alert(1)"/>')],
    ['a foreignObject with html', wrap('<foreignObject><iframe src="https://evil.example"/></foreignObject>')],
    ['an external image', wrap('<image href="https://evil.example/x.png" width="1" height="1"/>')],
    [
      'a local file image',
      wrap(
        '<image xlink:href="file:///etc/passwd" width="1" height="1"/>',
        'xmlns:xlink="http://www.w3.org/1999/xlink"',
      ),
    ],
    ['an embedded data image', wrap('<image href="data:image/png;base64,AAAA" width="1" height="1"/>')],
    ['an external use', wrap('<use href="https://evil.example/a.svg#x"/>')],
    ['a javascript link', wrap('<a href="javascript:alert(1)"><rect width="1" height="1"/></a>')],
    ['a javascript link hidden by spaces', wrap('<use href=" java\tscript:alert(1)"/>')],
    ['an animate that sets a link', wrap('<a><animate attributeName="href" values="javascript:alert(1)"/></a>')],
    ['a set element', wrap('<set attributeName="onmouseover" to="alert(1)"/>')],
    ['a style import', wrap('<style>@import url(https://evil.example/x.css);</style>')],
    ['a style with an outside url', wrap('<rect style="fill:url(https://evil.example/x)" width="1" height="1"/>')],
    ['a font from outside', wrap('<style>@font-face{font-family:x;src:url(//evil.example/f.woff)}</style>')],
    ['a css escape trick', wrap('<style>.a{background:\\75rl(//evil.example)}</style>')],
    [
      'an entity bomb',
      `<!DOCTYPE svg [<!ENTITY a "aaaaaaaaaa"><!ENTITY b "&a;&a;&a;&a;&a;">]><svg xmlns="http://www.w3.org/2000/svg">&b;</svg>`,
    ],
    [
      'an external entity',
      `<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]><svg xmlns="http://www.w3.org/2000/svg">&x;</svg>`,
    ],
    ['a processing instruction', `<?xml-stylesheet href="https://evil.example/x.css"?>${GOOD}`],
    ['an unknown namespace', wrap('<rect width="1" height="1"/>', 'xmlns:evil="http://evil.example/ns"')],
    ['two drawings in one file', `${GOOD}${GOOD}`],
    ['an html page', '<html><body><svg/></body></html>'],
    ['broken xml', '<svg xmlns="http://www.w3.org/2000/svg"><g></svg>'],
  ]
  it.each(bad)('refuses %s', (_name, svg) => {
    expect(checkSvg(svg).ok).toBe(false)
  })

  it('refuses a drawing that is nested absurdly deep or has far too many parts', () => {
    expect(checkSvg(wrap('<g>'.repeat(60) + '</g>'.repeat(60))).ok).toBe(false)
    expect(checkSvg(wrap('<rect width="1" height="1"/>'.repeat(25_000))).ok).toBe(false)
  })

  it('css helper: fragment links are fine, everything else is not', () => {
    expect(cssIsSafe('fill:url(#a);stroke:red')).toBe(true)
    expect(cssIsSafe("fill:url('#a')")).toBe(true)
    expect(cssIsSafe('fill:url(http://x/y)')).toBe(false)
    expect(cssIsSafe('fill:url(data:image/svg+xml;base64,AAAA)')).toBe(false)
    expect(cssIsSafe('width:expression(alert(1))')).toBe(false)
  })
})

describe('cleaning a picture', () => {
  it('re-encodes a PNG into a fresh PNG of the same size', async () => {
    const r = await cleanUpload(await png(40, 30))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.file.mime).toBe('image/png')
      expect(r.file.width).toBe(40)
      expect(sniff(r.file.data)).toBe('png')
    }
  })

  it('keeps a JPEG as a JPEG', async () => {
    const r = await cleanUpload(await jpg())
    expect(r.ok && r.file.mime).toBe('image/jpeg')
  })

  it('drops hidden metadata such as a GPS position', async () => {
    const withExif = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#fff' } })
      .jpeg()
      .withExif({ IFD0: { Copyright: 'secret-owner-name' }, IFD3: { GPSLatitudeRef: 'N' } })
      .toBuffer()
    expect(withExif.includes(Buffer.from('secret-owner-name'))).toBe(true)
    const r = await cleanUpload(withExif)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.file.data.includes(Buffer.from('secret-owner-name'))).toBe(false)
  })

  it('turns a good SVG into a PNG, so no markup is ever stored', async () => {
    const r = await cleanUpload(Buffer.from(GOOD))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.source).toBe('svg')
      expect(r.file.mime).toBe('image/png')
      expect(r.file.data.includes(Buffer.from('<svg'))).toBe(false)
      expect(r.file.width).toBeGreaterThan(100)
    }
  })

  it('refuses a script-laden SVG with a reason, and stores nothing', async () => {
    const r = await cleanUpload(Buffer.from(wrap('<script>alert(1)</script><rect width="1" height="1"/>')))
    expect(r).toMatchObject({ ok: false })
  })

  it('shrinks a huge picture to the size limit', async () => {
    const r = await cleanUpload(await png(5000, 100))
    expect(r.ok && r.file.width).toBe(2400)
  })

  it('refuses oversize, empty, disguised and corrupt files', async () => {
    expect(await cleanUpload(Buffer.alloc(0))).toMatchObject({ ok: false })
    expect(await cleanUpload(Buffer.alloc(MAX_FILE_BYTES + 1, 1))).toMatchObject({ ok: false })
    expect(await cleanUpload(Buffer.from('%PDF-1.7 hello world, not a picture'))).toMatchObject({ ok: false })
    const truncated = (await png(200, 200)).subarray(0, 60)
    expect(await cleanUpload(truncated)).toMatchObject({ ok: false })
  })

  it('refuses a picture that is small to send but enormous when opened', async () => {
    const huge = await sharp({ create: { width: 9000, height: 9000, channels: 3, background: '#000' } })
      .png({ compressionLevel: 9 })
      .toBuffer()
    expect(huge.length).toBeLessThan(MAX_FILE_BYTES)
    expect(await cleanUpload(huge)).toMatchObject({ ok: false })
  })
})
