'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link } from '@/i18n/navigation'

export function PortalForgot() {
  const t = useTranslations('portal.forgot')
  const locale = useLocale()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/users/forgot-password', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: String(form.get('email') ?? '').trim(), locale }),
      })
      if (res.status === 429) setError(t('tooMany'))
      else if (res.ok) setDone(true)
      else setError(t('network'))
    } catch {
      setError(t('network'))
    } finally {
      setBusy(false)
    }
  }

  const input = 'min-h-11 w-full rounded-lg border border-black/30 bg-white px-3 py-2'
  return (
    <div className="mx-auto grid max-w-xl gap-6">
      {done ? (
        <section
          aria-labelledby="forgot-h"
          className="grid gap-4 card-tex rounded-2xl border border-black/10 bg-white p-6"
        >
          <h2 id="forgot-h" className="text-2xl">
            {t('doneTitle')}
          </h2>
          <p role="status">{t('done')}</p>
        </section>
      ) : (
        <form
          onSubmit={submit}
          aria-labelledby="forgot-h"
          className="grid gap-5 card-tex rounded-2xl border border-black/10 bg-white p-6"
        >
          <h2 id="forgot-h" className="text-2xl">
            {t('title')}
          </h2>
          <p>{t('text')}</p>
          <label className="grid gap-1">
            <span className="font-medium">{t('email')}</span>
            <input name="email" type="email" required autoComplete="username" className={input} />
          </label>
          <div role="alert" className="min-h-6 font-medium text-cherry">
            {error}
          </div>
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-full bg-canopy px-6 py-2 font-medium text-mist disabled:opacity-60"
          >
            {busy ? t('busy') : t('submit')}
          </button>
        </form>
      )}
      <p>
        <Link href="/portal" className="underline underline-offset-4">
          {t('back')}
        </Link>
      </p>
    </div>
  )
}
