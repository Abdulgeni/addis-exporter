'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link } from '@/i18n/navigation'

export function PortalSignIn() {
  const t = useTranslations('portal.signIn')
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: String(form.get('email') ?? '').trim(),
          password: String(form.get('password') ?? ''),
        }),
      })
      if (res.ok) {
        router.refresh()
        return
      }
      const body = (await res.json().catch(() => null)) as { errors?: { message?: string }[] } | null
      const locked = body?.errors?.some((x) => /locked/i.test(x.message ?? ''))
      setError(locked ? t('locked') : t('wrong'))
    } catch {
      setError(t('network'))
    } finally {
      setBusy(false)
    }
  }

  const input = 'min-h-11 w-full rounded-lg border border-black/30 bg-white px-3 py-2'
  return (
    <div className="mx-auto grid max-w-xl gap-6">
      <form
        onSubmit={submit}
        aria-labelledby="signin-h"
        className="grid gap-5 card-tex rounded-2xl border border-black/10 bg-white p-6"
      >
        <h2 id="signin-h" className="text-2xl">
          {t('title')}
        </h2>
        <p>{t('text')}</p>
        <label className="grid gap-1">
          <span className="font-medium">{t('email')}</span>
          <input name="email" type="email" required autoComplete="username" className={input} />
        </label>
        <label className="grid gap-1">
          <span className="font-medium">{t('password')}</span>
          <input name="password" type="password" required autoComplete="current-password" className={input} />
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
        <Link href="/portal/forgot" className="inline-flex min-h-11 items-center underline underline-offset-4">
          {t('forgot')}
        </Link>
      </form>
      <p>
        {t('noAccount')}{' '}
        <Link href="/contact" className="underline underline-offset-4">
          {t('contact')}
        </Link>
      </p>
    </div>
  )
}
