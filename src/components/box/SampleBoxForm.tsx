'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { Copy } from '@/components/Copy'
import { Link } from '@/i18n/navigation'
import { SAMPLE_CAP } from '@/lib/constants'
import { clearBox, removeItem, useSampleBox } from './store'

type Done = { ref: string; mailSent: boolean; email: string }

export function SampleBoxForm({ dhlNote }: { dhlNote: string }) {
  const t = useTranslations('box')
  const f = useTranslations('box.form')
  const locale = useLocale()
  const box = useSampleBox()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<Done | null>(null)

  if (done) {
    return (
      <div role="status" className="card-tex rounded-2xl border border-black/10 bg-white p-6">
        <p className="text-xl">{t('success', { ref: done.ref })}</p>
        <p className="mt-2">{done.mailSent ? t('successMail', { email: done.email }) : t('successNoMail')}</p>
      </div>
    )
  }

  if (box.length === 0) {
    return (
      <div>
        <p className="text-lg">{t('empty')}</p>
        <Link
          href="/coffee"
          className="mt-4 inline-flex min-h-11 items-center rounded-full bg-canopy px-6 py-2 font-medium text-mist"
        >
          {t('browse')}
        </Link>
      </div>
    )
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const d = new FormData(e.currentTarget)
    const body = {
      name: String(d.get('name') ?? ''),
      company: String(d.get('company') ?? ''),
      email: String(d.get('email') ?? ''),
      country: String(d.get('country') ?? ''),
      shippingAddress: String(d.get('address') ?? ''),
      message: String(d.get('message') ?? ''),
      consent: d.get('consent') === 'on',
      website: String(d.get('website') ?? ''),
      locale,
      lots: box.map((b) => b.lotId),
    }
    try {
      const res = await fetch('/api/sample-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const j = (await res.json()) as { ok: boolean; ref?: string; mailSent?: boolean; error?: string }
      if (res.ok && j.ok && j.ref) {
        clearBox()
        setDone({ ref: j.ref, mailSent: Boolean(j.mailSent), email: body.email })
      } else setError(t(`errors.${j.error === 'tooMany' || j.error === 'box' ? j.error : 'generic'}`))
    } catch {
      setError(t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const input = 'min-h-11 w-full rounded-lg border border-black/30 bg-white px-3 py-2'
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
      <section aria-labelledby="box-h">
        <h2 id="box-h" className="text-2xl">
          {t('count', { count: box.length })}
        </h2>
        <ul className="mt-4 divide-y divide-black/10 card-tex rounded-2xl border border-black/10 bg-white">
          {box.map((b) => (
            <li key={b.lotId} className="flex items-center justify-between gap-3 px-4 py-3">
              <span>
                <span className="block font-medium">{b.name}</span>
                <span className="block font-mono text-sm text-black/65">
                  {b.lotId} · {b.process}
                </span>
              </span>
              <button
                type="button"
                onClick={() => removeItem(b.lotId)}
                className="min-h-11 rounded-full border border-black/30 px-4 py-2 text-sm"
                aria-label={t('remove', { lot: b.lotId })}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-black/65">
          {box.length}/{SAMPLE_CAP}
        </p>
        <p className="mt-4">
          <Copy>{dhlNote}</Copy>
        </p>
        <p className="mt-3 text-sm text-black/70">{t('note')}</p>
      </section>

      <form
        onSubmit={submit}
        className="grid gap-4 card-tex rounded-2xl border border-black/10 bg-white p-6"
        noValidate={false}
      >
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
          <span className="font-medium">{f('country')}</span>
          <input name="country" required minLength={2} maxLength={80} autoComplete="country-name" className={input} />
        </label>
        <label className="grid gap-1">
          <span className="font-medium">{f('address')}</span>
          <textarea
            name="address"
            required
            minLength={5}
            maxLength={500}
            rows={3}
            autoComplete="street-address"
            className={input}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-medium">{f('message')}</span>
          <textarea name="message" maxLength={1500} rows={3} className={input} />
        </label>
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
    </div>
  )
}
