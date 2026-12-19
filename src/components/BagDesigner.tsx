'use client'

import { useTranslations } from 'next-intl'
import { useMemo, useRef, useState } from 'react'
import { Copy } from '@/components/Copy'
import {
  BAG_H,
  BAG_W,
  type BagDesign,
  DEFAULT_DESIGN,
  describeDesign,
  INKS,
  type InkKey,
  renderBagSvg,
} from '@/lib/bag'
import { type Extras, QuoteForm } from './QuoteForm'

// The untouched design is served as a normal file, so the first picture is an ordinary cacheable download.
const DEFAULT_SRC = '/brand/bag-default.svg'
const DEFAULT_JSON = JSON.stringify(DEFAULT_DESIGN)

const MAX_LOGO = 3_000_000
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml']

const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(new Error('read'))
    r.readAsDataURL(file)
  })
}

/** Draws the bag picture into a canvas in the browser and returns it as a PNG (download) or a JPEG (sent with the quote). */
async function render(svg: string, scale: number, type: 'image/png' | 'image/jpeg'): Promise<Blob> {
  const img = new Image()
  img.decoding = 'async'
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('image'))
    img.src = svgUrl(svg)
  })
  const canvas = document.createElement('canvas')
  canvas.width = BAG_W * scale
  canvas.height = BAG_H * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), type, 0.88),
  )
}

export function BagDesigner() {
  const t = useTranslations('bag')
  const [design, setDesign] = useState<BagDesign>(DEFAULT_DESIGN)
  const [logo, setLogo] = useState<{ file: File; href: string } | null>(null)
  const [logoError, setLogoError] = useState('')
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const current = useMemo(() => ({ ...design, hasLogo: Boolean(logo) }), [design, logo])
  const svg = useMemo(() => renderBagSvg(current, logo?.href), [current, logo])
  const set = <K extends keyof BagDesign>(k: K, v: BagDesign[K]) => setDesign((d) => ({ ...d, [k]: v }))

  async function pickLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    setLogoError('')
    if (!file) return
    if (!LOGO_TYPES.includes(file.type)) return setLogoError(t('errors.logoType'))
    if (file.size > MAX_LOGO) return setLogoError(t('errors.logoSize'))
    try {
      setLogo({ file, href: await readAsDataUrl(file) })
    } catch {
      setLogoError(t('errors.logoRead'))
    }
  }
  function removeLogo() {
    setLogo(null)
    setLogoError('')
    if (fileInput.current) fileInput.current.value = ''
  }

  async function download() {
    setBusy(true)
    try {
      const blob = await render(svg, 2, 'image/png')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'addis-exporter-bag-preview.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    } catch {
      setLogoError(t('errors.png'))
    } finally {
      setBusy(false)
    }
  }

  async function getExtras(): Promise<Extras> {
    const files: NonNullable<Extras['files']> = [
      { field: 'preview', blob: await render(svg, 1.5, 'image/jpeg'), name: 'bag-preview.jpg' },
    ]
    if (logo) files.push({ field: 'logo', blob: logo.file, name: logo.file.name })
    return {
      design: current,
      files,
      specFallback: `Printed jute bag quote request.\n${describeDesign(current).join('\n')}`,
    }
  }

  const box = 'min-h-11 w-full rounded-lg border border-black/30 bg-white px-3 py-2'
  const label = 'grid gap-1'
  const inkGroup = (field: 'textInk' | 'bandInk' | 'markInk', name: string) => (
    <fieldset className="grid gap-2">
      <legend className="font-medium">{name}</legend>
      <div className="flex flex-wrap gap-2">
        {INKS.map((i) => (
          <label key={i.key} className="relative">
            <input
              type="radio"
              name={field}
              value={i.key}
              checked={design[field] === i.key}
              onChange={() => set(field, i.key as InkKey)}
              className="peer sr-only"
            />
            <span
              className="grid size-11 cursor-pointer place-items-center rounded-full border-2 border-black/25 peer-checked:ring-4 peer-checked:ring-roast peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2"
              style={{ background: i.hex }}
            >
              <span className="sr-only">{i.name}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )

  return (
    <div className="keep-light grid gap-14 rounded-2xl p-4 sm:p-6">
      <p className="max-w-[68ch] text-lg">{t('intro')}</p>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,420px)_1fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <img
            src={JSON.stringify(current) === DEFAULT_JSON ? DEFAULT_SRC : svgUrl(svg)}
            width={BAG_W}
            height={BAG_H}
            alt={t('preview.alt', { brand: design.brandLine || '-' })}
            className="h-auto w-full card-tex rounded-2xl border border-black/10 bg-white"
          />
          <button
            type="button"
            onClick={download}
            disabled={busy}
            className="mt-4 min-h-11 w-full rounded-full border border-black/30 bg-white px-6 py-2 font-medium disabled:opacity-60"
          >
            {busy ? t('preview.busy') : t('preview.download')}
          </button>
        </div>

        <div className="grid content-start gap-8">
          <fieldset className="grid gap-4 card-tex rounded-2xl border border-black/10 bg-white p-5">
            <legend className="px-1 text-xl">{t('logo.title')}</legend>
            <label className={label}>
              <span className="font-medium">{t('logo.file')}</span>
              <input
                ref={fileInput}
                type="file"
                accept="image/png,image/jpeg,image/svg+xml"
                onChange={pickLogo}
                className={box}
              />
              <span className="text-sm text-black/70">{t('logo.help')}</span>
            </label>
            <p role="alert" className="min-h-5 text-cherry">
              {logoError}
            </p>
            {logo ? (
              <>
                <button
                  type="button"
                  onClick={removeLogo}
                  className="min-h-11 w-fit rounded-full border border-black/30 px-5 py-2"
                >
                  {t('logo.remove')}
                </button>
                {(
                  [
                    ['logoScale', 'logo.scale', 10],
                    ['logoX', 'logo.x', 0],
                    ['logoY', 'logo.y', 0],
                  ] as const
                ).map(([k, key, min]) => (
                  <label key={k} className={label}>
                    <span className="font-medium">{t(key)}</span>
                    <input
                      type="range"
                      min={min}
                      max={100}
                      value={design[k]}
                      onChange={(e) => set(k, Number(e.target.value))}
                      className="h-11 w-full accent-[#1c150f]"
                    />
                  </label>
                ))}
              </>
            ) : null}
          </fieldset>

          <fieldset className="grid gap-4 card-tex rounded-2xl border border-black/10 bg-white p-5">
            <legend className="px-1 text-xl">{t('text.title')}</legend>
            <label className={label}>
              <span className="font-medium">{t('text.brand')}</span>
              <input
                value={design.brandLine}
                maxLength={40}
                onChange={(e) => set('brandLine', e.target.value)}
                className={box}
              />
            </label>
            <label className={label}>
              <span className="font-medium">{t('text.origin')}</span>
              <input
                value={design.originLine}
                maxLength={40}
                onChange={(e) => set('originLine', e.target.value)}
                className={box}
              />
            </label>
          </fieldset>

          <fieldset className="grid gap-4 card-tex rounded-2xl border border-black/10 bg-white p-5">
            <legend className="px-1 text-xl">{t('ico.title')}</legend>
            <p className="text-sm text-black/70">{t('ico.help')}</p>
            <div className="grid gap-4 sm:grid-cols-3">
              {(
                [
                  ['icoCountry', 'ico.country', 6],
                  ['icoExporter', 'ico.exporter', 12],
                  ['icoLot', 'ico.lot', 12],
                ] as const
              ).map(([k, key, max]) => (
                <label key={k} className={label}>
                  <span className="font-medium">{t(key)}</span>
                  <input
                    value={design[k]}
                    maxLength={max}
                    pattern="[A-Za-z0-9 ./\-]*"
                    onChange={(e) => set(k, e.target.value)}
                    className={box}
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="grid gap-5 card-tex rounded-2xl border border-black/10 bg-white p-5">
            <legend className="px-1 text-xl">{t('ink.title')}</legend>
            {inkGroup('textInk', t('ink.text'))}
            {inkGroup('bandInk', t('ink.band'))}
            {inkGroup('markInk', t('ink.mark'))}
            <p className="text-sm text-black/70">
              <Copy>{t('inksNote')}</Copy>
            </p>
          </fieldset>

          <fieldset className="grid gap-3 card-tex rounded-2xl border border-black/10 bg-white p-5">
            <legend className="px-1 text-xl">{t('liner.title')}</legend>
            {(['none', 'ecotact'] as const).map((l) => (
              <label key={l} className="flex min-h-11 items-center gap-3">
                <input
                  type="radio"
                  name="liner"
                  checked={design.liner === l}
                  onChange={() => set('liner', l)}
                  className="size-5"
                />
                <span>{t(`liner.${l}`)}</span>
              </label>
            ))}
            <label className={label}>
              <span className="font-medium">{t('quantity')}</span>
              <input
                type="number"
                min={1}
                max={10000000}
                inputMode="numeric"
                value={design.quantity}
                onChange={(e) =>
                  set('quantity', Math.max(1, Math.min(10_000_000, Math.round(Number(e.target.value) || 1))))
                }
                className={box}
              />
            </label>
          </fieldset>
        </div>
      </div>

      <QuoteForm types={['bag']} specOptional allowAttachment={false} getExtras={getExtras} headingId="bag-quote-h" />
    </div>
  )
}
