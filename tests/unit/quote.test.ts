import { describe, expect, it } from 'vitest'
import { BagDesignSchema, DEFAULT_DESIGN, describeDesign, INKS, icoText, renderBagSvg } from '@/lib/bag'
import { composeQuoteEmails, fieldsFromForm, QuoteFieldsSchema } from '@/lib/quote-request'
import { safeName } from '@/lib/quote-service'

const form = (o: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries(o)) f.set(k, v)
  return f
}
const good = {
  type: 'milling',
  name: 'Anna Berg',
  email: 'anna@example.com',
  spec: 'Two tonnes of natural lots for export in March.',
  consent: 'true',
  locale: 'en',
}

describe('quote form fields', () => {
  it('accepts a good request and fills the defaults', () => {
    const r = QuoteFieldsSchema.safeParse(fieldsFromForm(form(good)))
    expect(r.success).toBe(true)
    if (r.success) expect([r.data.company, r.data.website]).toEqual(['', ''])
  })

  it.each([
    ['no consent', { consent: 'false' }],
    ['unknown type', { type: 'spa' }],
    ['short request', { spec: 'help' }],
    ['bad email', { email: 'anna@' }],
    ['huge request', { spec: 'x'.repeat(3001) }],
  ])('rejects %s', (_n, change) => {
    expect(QuoteFieldsSchema.safeParse(fieldsFromForm(form({ ...good, ...change }))).success).toBe(false)
  })

  it('ignores a status or owner sent along', () => {
    const r = QuoteFieldsSchema.safeParse(fieldsFromForm(form({ ...good, status: 'approved', requester: '1' })))
    expect(r.success && Object.keys(r.data)).not.toContain('status')
  })

  it('a design that is not JSON, or has a bad value, is refused', () => {
    expect(QuoteFieldsSchema.safeParse(fieldsFromForm(form({ ...good, type: 'bag', design: '{nope' }))).success).toBe(
      false,
    )
    const bad = JSON.stringify({ ...DEFAULT_DESIGN, textInk: '#ff0000' })
    expect(QuoteFieldsSchema.safeParse(fieldsFromForm(form({ ...good, type: 'bag', design: bad }))).success).toBe(false)
  })
})

describe('bag design', () => {
  it('the default design is valid', () => {
    expect(BagDesignSchema.safeParse(DEFAULT_DESIGN).success).toBe(true)
  })

  it.each([
    ['ink that is not on the list', { textInk: 'pink' }],
    ['no bags', { quantity: 0 }],
    ['fractional bags', { quantity: 2.5 }],
    ['logo too small', { logoScale: 5 }],
    ['logo off the bag', { logoX: 120 }],
    ['long brand line', { brandLine: 'x'.repeat(41) }],
    ['line break in a line', { brandLine: 'a\nb' }],
    ['symbols in the ICO mark', { icoLot: '<b>1</b>' }],
    ['unknown liner', { liner: 'plastic' }],
  ])('refuses %s', (_n, change) => {
    expect(BagDesignSchema.safeParse({ ...DEFAULT_DESIGN, ...change }).success).toBe(false)
  })

  it('the ICO mark prints the filled parts in order', () => {
    expect(icoText({ icoCountry: 'ET', icoExporter: '', icoLot: '14' })).toBe('ET / 14')
    expect(icoText({ icoCountry: '', icoExporter: '', icoLot: '' })).toBe('')
  })

  it('the picture is plain SVG with no script or event handlers', () => {
    const svg = renderBagSvg({ ...DEFAULT_DESIGN, brandLine: 'Café Addis', icoExporter: 'EX-1' })
    expect(svg).toContain('Café Addis')
    expect(svg).toContain('<svg')
    expect(svg).not.toContain('<script')
    expect(svg).not.toMatch(/\son[a-z]+=/i)
    expect(svg).not.toContain('<filter') // feTurbulence made the first paint slow on phones
  })

  it('escapes hostile text so it cannot become markup', () => {
    const svg = renderBagSvg({ ...DEFAULT_DESIGN, brandLine: '"><script>alert(1)</script>', originLine: "' onload='x" })
    expect(svg).not.toContain('<script>')
    expect(svg).toContain('&lt;script&gt;')
    expect(svg).toContain('&apos;')
  })

  it('takes colours only from the ink list', () => {
    const svg = renderBagSvg({ ...DEFAULT_DESIGN, textInk: 'cherry' })
    expect(svg).toContain(INKS.find((i) => i.key === 'cherry')?.hex)
  })

  it('accepts only a base64 picture as the logo, and ignores anything else', () => {
    const ok = renderBagSvg({ ...DEFAULT_DESIGN, hasLogo: true }, 'data:image/png;base64,AAAA')
    expect(ok).toContain('href="data:image/png;base64,AAAA"')
    for (const bad of [
      'https://evil.example/x.png',
      'javascript:alert(1)',
      'data:text/html;base64,AAAA',
      '"><script>',
    ]) {
      const svg = renderBagSvg({ ...DEFAULT_DESIGN, hasLogo: true }, bad)
      expect(svg).not.toContain(bad)
      expect(svg).toContain('Your logo')
    }
  })

  it('a very long line is shrunk to fit instead of running off the bag', () => {
    const size = (s: string) =>
      Number(
        /font-weight="700" font-size="([\d.]+)"[^>]*>Brand/.exec(s)?.[1] ??
          /font-size="([\d.]+)" fill="#1b1b1b">x/.exec(s)?.[1],
      )
    const short = renderBagSvg({ ...DEFAULT_DESIGN, brandLine: 'Brand' })
    const long = renderBagSvg({ ...DEFAULT_DESIGN, brandLine: 'x'.repeat(40) })
    expect(size(short)).toBe(40)
    expect(size(long)).toBeLessThan(25)
  })

  it('is deterministic', () => {
    expect(renderBagSvg(DEFAULT_DESIGN)).toBe(renderBagSvg(DEFAULT_DESIGN))
  })
})

describe('quote emails and file names', () => {
  const input = QuoteFieldsSchema.parse(fieldsFromForm(form({ ...good, name: 'Eve\r\nBcc: evil@example.com' })))

  it('a header-injection attempt in the name cannot add a header line', () => {
    const { team, buyer } = composeQuoteEmails(input, 'QR-5', [], [])
    expect(team.subject).not.toMatch(/[\r\n]/)
    expect(buyer.subject).not.toMatch(/[\r\n]/)
  })

  it('the team email lists the request, the design and the pictures, and attaches them', () => {
    const bag = QuoteFieldsSchema.parse(
      fieldsFromForm(
        form({ ...good, type: 'bag', design: JSON.stringify({ ...DEFAULT_DESIGN, brandLine: 'Café Addis' }) }),
      ),
    )
    const att = [{ filename: 'preview-1.png', content: 'QQ==' }]
    const { team, buyer } = composeQuoteEmails(
      bag,
      'QR-5',
      [{ kind: 'preview', name: 'preview-1.png', bytes: 2048, width: 1200, height: 1600 }],
      att,
    )
    expect(team.subject).toBe('Quote request QR-5 (Printed jute bags): Anna Berg')
    expect(team.text).toContain('Brand line: Café Addis')
    expect(team.text).toContain('preview: preview-1.png (1200x1600, 2 KB)')
    expect(team.attachments).toEqual(att)
    expect(buyer.text).toContain('This is not an order')
    expect(buyer.attachments).toBeUndefined()
    expect(describeDesign(bag.design ?? DEFAULT_DESIGN)).toContain('Liner: No liner')
  })

  it('file names are reduced to safe characters', () => {
    expect(safeName('../../etc/passwd')).toBe('passwd')
    expect(safeName('C:\\Users\\x\\logo final (1).png')).toBe('logo-final-1-.png')
    expect(safeName('<script>.png')).toBe('script-.png')
    expect(safeName('...')).toBe('upload')
    expect(safeName('x'.repeat(200)).length).toBe(60)
  })
})

describe('default bag picture file', () => {
  it('public/brand/bag-default.svg is exactly what the code draws for the default design', async () => {
    const { readFileSync } = await import('node:fs')
    expect(readFileSync('public/brand/bag-default.svg', 'utf8')).toBe(renderBagSvg(DEFAULT_DESIGN))
  })
})
