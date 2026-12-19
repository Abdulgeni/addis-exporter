'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { Copy } from '@/components/Copy'
import type { BagDesign } from '@/lib/bag'
import { CONTACT } from '@/lib/contact'

export type QuoteType = 'bag' | 'ecotact' | 'milling' | 'storage' | 'qc' | 'ppwr-docs' | 'trace-iq-unit'
export type Extras = {
  design?: BagDesign
  files?: { field: 'preview' | 'logo'; blob: Blob; name: string }[]
  /** Used as the request text when the visitor left it empty (the designer fills it from the design). */
  specFallback?: string
}

const MAX_FILE = 3_000_000
const MAX_TOTAL = 4_000_000
const OK_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml']

type Done = { ref: string; mailSent: boolean; email: string }

/** One form for every quote and booking request. Files are checked here for speed and again, properly, on the server. */
export function QuoteForm({
  types,
  defaultType,
  specOptional = false,
  allowAttachment = true,
  getExtras,
  headingId = 'quote-h',
}: {
  types: QuoteType[]
  defaultType?: QuoteType
  specOptional?: boolean
  allowAttachment?: boolean
  getExtras?: () => Promise<Extras>
  headingId?: string
}) {
  const t = useTranslations('quote')
  const f = useTranslations('quote.form')
  const locale = useLocale()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<Done | null>(null)

  if (done) {
    return (
      <div role="status" className="card-tex rounded-2xl border border-black/10 bg-white p-6">
        <h2 className="text-2xl">{t('success.title')}</h2>
        <p className="mt-2 text-lg">{t('success.text', { ref: done.ref })}</p>
        <p className="mt-2">{done.mailSent ? t('success.mail', { email: done.email }) : t('success.noMail')}</p>
      </div>
    )
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const d = new FormData(e.currentTarget)
    const body = new FormData()
    const email = String(d.get('email') ?? '')
    let spec = String(d.get('spec') ?? '').trim()

    const picked = d.get('attachment')
    const files: { field: string; blob: Blob; name: string }[] = []
    if (picked instanceof File && picked.size > 0) {
      if (!OK_TYPES.includes(picked.type)) return setError(t('errors.fileType'))
      files.push({ field: 'attachment', blob: picked, name: picked.name })
    }
    setBusy(true)
    try {
      const extras = getExtras ? await getExtras() : {}
      for (const x of extras.files ?? []) files.push(x)
      if (files.some((x) => x.blob.size > MAX_FILE) || files.reduce((n, x) => n + x.blob.size, 0) > MAX_TOTAL) {
        setError(t('errors.fileSize'))
        return
      }
      if (spec.length < 10 && extras.specFallback) spec = extras.specFallback
      body.set('type', String(d.get('type') ?? defaultType ?? types[0]))
      body.set('name', String(d.get('name') ?? ''))
      body.set('company', String(d.get('company') ?? ''))
      body.set('email', email)
      body.set('spec', spec)
      body.set('consent', d.get('consent') === 'on' ? 'true' : 'false')
      body.set('website', String(d.get('website') ?? ''))
      body.set('locale', locale)
      if (extras.design) body.set('design', JSON.stringify(extras.design))
      for (const x of files) body.append(x.field, x.blob, x.name)

      const res = await fetch('/api/quotes', { method: 'POST', body })
      const j = (await res.json()) as { ok: boolean; ref?: string; mailSent?: boolean; error?: string; detail?: string }
      if (res.ok && j.ok && j.ref) setDone({ ref: j.ref, mailSent: Boolean(j.mailSent), email })
      else if (j.error === 'file') setError(t('errors.file', { detail: j.detail ?? '' }))
      else setError(t(`errors.${j.error === 'tooMany' ? 'tooMany' : 'generic'}`))
    } catch {
      setError(t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const input = 'min-h-11 w-full rounded-lg border border-black/30 bg-white px-3 py-2'
  return (
    <form
      onSubmit={submit}
      aria-labelledby={headingId}
      className="grid gap-4 card-tex rounded-2xl border border-black/10 bg-white p-6"
    >
      {types.length > 1 ? (
        <label className="grid gap-1">
          <span className="font-medium">{f('type')}</span>
          <select name="type" defaultValue={defaultType ?? types[0]} className={input}>
            {types.map((x) => (
              <option key={x} value={x}>
                {t(`types.${x}`)}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <input type="hidden" name="type" value={types[0]} />
      )}
      <label className="grid gap-1">
        <span className="font-medium">{f('name')}</span>
        <input name="name" required minLength={2} maxLength={120} autoComplete="name" className={input} />
      </label>
      <label className="grid gap-1">
        <span className="font-medium">{f('company')}</span>
        <input name="company" maxLength={120} autoComplete="organization" className={input} />
      </label>
      <label className="grid gap-1">
        <span className="font-medium">{f('email')}</span>
        <input name="email" type="email" required maxLength={200} autoComplete="email" className={input} />
      </label>
      <label className="grid gap-1">
        <span className="font-medium">{specOptional ? f('specOptional') : f('spec')}</span>
        <textarea
          name="spec"
          required={!specOptional}
          minLength={specOptional ? undefined : 10}
          maxLength={3000}
          rows={4}
          className={input}
        />
      </label>
      {allowAttachment ? (
        <label className="grid gap-1">
          <span className="font-medium">{f('attachment')}</span>
          <input name="attachment" type="file" accept="image/png,image/jpeg,image/svg+xml" className={input} />
          <span className="text-sm text-black/70">{f('attachmentHelp', { email: CONTACT.email })}</span>
        </label>
      ) : null}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label className="flex items-start gap-3">
        <input type="checkbox" name="consent" required className="mt-1 size-5" />
        <span>
          <Copy>{f('consent')}</Copy>
        </span>
      </label>
      <p role="alert" className="min-h-6 text-cherry">
        {error}
      </p>
      <button
        type="submit"
        disabled={busy}
        className="min-h-11 rounded-full bg-canopy px-6 py-2 font-medium text-mist disabled:opacity-60"
      >
        {busy ? f('sending') : f('submit')}
      </button>
    </form>
  )
}
