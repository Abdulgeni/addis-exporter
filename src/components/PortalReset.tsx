'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'

const PROBLEMS = ['short', 'long', 'common', 'repetitive', 'email'] as const

export function PortalReset() {
  const t = useTranslations('portal.reset')
  const [token, setToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  // The link carries the token after a #, which the browser never sends to any server. Read it once, then take it
  // out of the address bar so it is not left in the page's history entry or a screenshot.
  useEffect(() => {
    const found = new URLSearchParams(window.location.hash.slice(1)).get('token')
    setToken(found ?? '')
    if (found) window.history.replaceState(null, '', window.location.pathname + window.location.search)
  }, [])

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const password = String(form.get('password') ?? '')
    if (password !== String(form.get('confirm') ?? '')) {
      setError(t('mismatch'))
      return
    }
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/users/reset-password', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      if (res.ok) {
        setDone(true)
        return
      }
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      const problem = PROBLEMS.find((p) => p === body?.error)
      if (res.status === 429) setError(t('tooMany'))
      else if (problem) setError(t(`problem.${problem}`))
      else setToken('') // the link is no good: show the "ask for a new link" message instead of the form
    } catch {
      setError(t('network'))
    } finally {
      setBusy(false)
    }
  }

  const input = 'min-h-11 w-full rounded-lg border border-black/30 bg-white px-3 py-2'
  if (token === null) return <div className="mx-auto max-w-xl" aria-busy="true" />
  if (done) {
    return (
      <div className="mx-auto grid max-w-xl gap-4 card-tex rounded-2xl border border-black/10 bg-white p-6">
        <h2 className="text-2xl">{t('doneTitle')}</h2>
        <p role="status">{t('done')}</p>
        <Link href="/portal" className="min-h-11 w-fit rounded-full bg-canopy px-6 py-2 font-medium text-mist">
          {t('signIn')}
        </Link>
      </div>
    )
  }
  if (!token) {
    return (
      <div className="mx-auto grid max-w-xl gap-4 card-tex rounded-2xl border border-black/10 bg-white p-6">
        <h2 className="text-2xl">{t('invalidTitle')}</h2>
        <p role="alert">{t('invalid')}</p>
        <Link href="/portal/forgot" className="font-medium text-roast underline underline-offset-4">
          {t('newLink')}
        </Link>
      </div>
    )
  }
  return (
    <form
      onSubmit={submit}
      aria-labelledby="reset-h"
      className="mx-auto grid max-w-xl gap-5 card-tex rounded-2xl border border-black/10 bg-white p-6"
    >
      <h2 id="reset-h" className="text-2xl">
        {t('title')}
      </h2>
      <p id="reset-rules">{t('rules')}</p>
      <label className="grid gap-1">
        <span className="font-medium">{t('password')}</span>
        <input
          name="password"
          type="password"
          required
          minLength={12}
          maxLength={128}
          autoComplete="new-password"
          aria-describedby="reset-rules"
          className={input}
        />
      </label>
      <label className="grid gap-1">
        <span className="font-medium">{t('confirm')}</span>
        <input name="confirm" type="password" required autoComplete="new-password" className={input} />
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
  )
}
