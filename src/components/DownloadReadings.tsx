'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { type Reading, readingsToCsv } from '@/lib/portal'

/** Fetches every reading from the readings API (the sign-in cookie goes with it) and saves them as a CSV file. */
export function DownloadReadings({ shipmentId, deviceId }: { shipmentId: number; deviceId: string }) {
  const t = useTranslations('portal.shipment')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function download() {
    setBusy(true)
    setMsg(null)
    try {
      const res = await fetch(`/api/shipments/${shipmentId}/readings`, { credentials: 'same-origin' })
      if (!res.ok) throw new Error(String(res.status))
      const body = (await res.json()) as { readings: Reading[] }
      const url = URL.createObjectURL(new Blob([readingsToCsv(body.readings)], { type: 'text/csv;charset=utf-8' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `trace-iq-${deviceId.replace(/[^A-Za-z0-9._-]/g, '_')}-readings.csv`
      document.body.append(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMsg({ ok: true, text: t('csvDone', { count: body.readings.length }) })
    } catch {
      setMsg({ ok: false, text: t('csvError') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={download}
        disabled={busy}
        className="min-h-11 rounded-full bg-canopy px-5 py-2 font-medium text-mist disabled:opacity-60"
      >
        {busy ? t('csvBusy') : t('csv')}
      </button>
      <span role="status" className={msg?.ok === false ? 'font-medium text-cherry' : 'text-black/70'}>
        {msg?.text}
      </span>
    </div>
  )
}
