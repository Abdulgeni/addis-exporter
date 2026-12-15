'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { LOT_STATUSES } from '@/lib/constants'

type Props = { id: number; lotId: string; bags: number | null; status: string }

/** A producer updates the bags and the availability of one of their own lots. Nothing else is sent. */
export function LotEditForm({ id, lotId, bags, status }: Props) {
  const t = useTranslations('portal.producer.edit')
  const s = useTranslations('portal.status')
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const bagsValue = Number(form.get('bags'))
    if (!Number.isInteger(bagsValue) || bagsValue < 0) return setMsg({ ok: false, text: t('error') })
    setBusy(true)
    setMsg(null)
    try {
      const res = await fetch(`/api/lots/${id}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ bags: bagsValue, status: String(form.get('status')) }),
      })
      if (res.ok) {
        setMsg({ ok: true, text: t('saved') })
        router.refresh()
      } else setMsg({ ok: false, text: res.status === 403 || res.status === 404 ? t('forbidden') : t('error') })
    } catch {
      setMsg({ ok: false, text: t('error') })
    } finally {
      setBusy(false)
    }
  }

  const field = 'min-h-11 rounded-lg border border-black/30 bg-white px-3 py-2'
  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
      <input
        name="bags"
        type="number"
        min={0}
        step={1}
        inputMode="numeric"
        defaultValue={bags ?? 0}
        aria-label={t('bagsFor', { lot: lotId })}
        className={`${field} w-24`}
      />
      <select name="status" defaultValue={status} aria-label={t('statusFor', { lot: lotId })} className={field}>
        {LOT_STATUSES.map((v) => (
          <option key={v} value={v}>
            {s(v)}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={busy}
        className="min-h-11 rounded-full bg-canopy px-5 py-2 font-medium text-mist disabled:opacity-60"
      >
        {busy ? t('saving') : t('save')}
      </button>
      <span role="status" className={msg?.ok ? 'text-leaf' : 'font-medium text-cherry'}>
        {msg?.text}
      </span>
    </form>
  )
}
