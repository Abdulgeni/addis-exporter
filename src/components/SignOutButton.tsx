'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

export function SignOutButton() {
  const t = useTranslations('portal.session')
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  async function out() {
    setBusy(true)
    try {
      await fetch('/api/users/logout', { method: 'POST', credentials: 'same-origin' })
    } finally {
      setBusy(false)
      router.refresh()
    }
  }
  return (
    <button
      type="button"
      onClick={out}
      disabled={busy}
      className="min-h-11 rounded-full border border-canopy px-5 py-2 font-medium text-canopy disabled:opacity-60"
    >
      {busy ? t('outBusy') : t('out')}
    </button>
  )
}
