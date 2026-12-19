'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useMemo, useState } from 'react'
import { Copy } from '@/components/Copy'
import {
  checkVisitDates,
  eatToday,
  formatInZone,
  isRealDay,
  MAX_GROUP,
  slotLabel,
  VISIT_HOURS,
  VISIT_SESSIONS,
} from '@/lib/visit'

type Done = { ref: string; icsPath: string; mailSent: boolean; email: string }
type Problem = 'format' | 'past' | 'order' | 'window' | 'far'

export function VisitForm() {
  const t = useTranslations('visit')
  const f = useTranslations('visit.form')
  const locale = useLocale()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<Done | null>(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [slot, setSlot] = useState(9)
  // Browser-only facts are read after mount, so the server and first client render agree.
  const [zone, setZone] = useState('')
  const [today, setToday] = useState('')
  useEffect(() => {
    setZone(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '')
    setToday(eatToday())
  }, [])

  const local = useMemo(() => {
    if (!zone || zone === 'Africa/Addis_Ababa' || !isRealDay(from)) return ''
    const when = formatInZone(from, slot, zone)
    return when ? f('local', { zone, when }) : ''
  }, [zone, from, slot, f])

  if (done) {
    return (
      <div role="status" className="card-tex rounded-2xl border border-black/10 bg-white p-6">
        <h2 className="text-2xl">{t('success.title')}</h2>
        <p className="mt-2 text-lg">{t('success.text', { ref: done.ref })}</p>
        <p className="mt-2">{done.mailSent ? t('success.mail', { email: done.email }) : t('success.noMail')}</p>
        {done.icsPath ? (
          <p className="mt-4">
            <a
              href={done.icsPath}
              download
              className="inline-flex min-h-11 items-center rounded-full bg-canopy px-6 py-2 font-medium text-mist"
            >
              {t('success.ics')}
            </a>
            <span className="mt-2 block text-sm text-black/70">{t('success.icsNote')}</span>
          </p>
        ) : null}
      </div>
    )
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const d = new FormData(e.currentTarget)
    const problem = checkVisitDates(from, to)
    if (problem) {
      setError(t(`errors.${problem}`))
      return
    }
    setBusy(true)
    const body = {
      session: String(d.get('session') ?? ''),
      from,
      to,
      slot,
      groupSize: Number(d.get('group')),
      name: String(d.get('name') ?? ''),
      email: String(d.get('email') ?? ''),
      notes: String(d.get('notes') ?? ''),
      consent: d.get('consent') === 'on',
      website: String(d.get('website') ?? ''),
      timeZone: zone,
      locale,
    }
    try {
      const res = await fetch('/api/visit-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const j = (await res.json()) as {
        ok: boolean
        ref?: string
        icsPath?: string
        mailSent?: boolean
        error?: string
        detail?: Problem
      }
      if (res.ok && j.ok && j.ref) {
        setDone({ ref: j.ref, icsPath: j.icsPath ?? '', mailSent: Boolean(j.mailSent), email: body.email })
      } else if (j.error === 'dates' && j.detail) setError(t(`errors.${j.detail}`))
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
      aria-labelledby="visit-form-h"
      className="grid gap-5 card-tex rounded-2xl border border-black/10 bg-white p-6"
    >
      <h2 id="visit-form-h" className="text-2xl">
        {f('title')}
      </h2>

      <fieldset className="grid gap-2">
        <legend className="mb-1 font-medium">{f('session')}</legend>
        {VISIT_SESSIONS.map((s, i) => (
          <label
            key={s}
            className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-black/20 p-3 has-[:checked]:border-roast has-[:checked]:bg-bean-2"
          >
            <input type="radio" name="session" value={s} defaultChecked={i === 0} required className="mt-1 size-5" />
            <span>
              <span className="block font-medium">{t(`sessions.${s}.name`)}</span>
              <span className="block text-sm text-black/70">{t(`sessions.${s}.text`)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1">
          <span className="font-medium">{f('from')}</span>
          <input
            type="date"
            name="from"
            required
            value={from}
            min={today || undefined}
            onChange={(e) => {
              setFrom(e.target.value)
              if (!to || to < e.target.value) setTo(e.target.value)
            }}
            className={input}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-medium">{f('to')}</span>
          <input
            type="date"
            name="to"
            required
            value={to}
            min={from || today || undefined}
            onChange={(e) => setTo(e.target.value)}
            className={input}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-medium">{f('slot')}</span>
          <select name="slot" value={slot} onChange={(e) => setSlot(Number(e.target.value))} className={input}>
            {VISIT_HOURS.map((h) => (
              <option key={h} value={h}>
                {slotLabel(h)} EAT
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          <span className="font-medium">{f('group')}</span>
          <input
            type="number"
            name="group"
            required
            min={1}
            max={MAX_GROUP}
            defaultValue={1}
            inputMode="numeric"
            className={input}
          />
        </label>
      </div>
      <p aria-live="polite" className="min-h-6 text-sm text-black/75">
        {local}
      </p>

      <label className="grid gap-1">
        <span className="font-medium">{f('name')}</span>
        <input name="name" required minLength={2} maxLength={120} autoComplete="name" className={input} />
      </label>
      <label className="grid gap-1">
        <span className="font-medium">{f('email')}</span>
        <input name="email" type="email" required maxLength={200} autoComplete="email" className={input} />
      </label>
      <label className="grid gap-1">
        <span className="font-medium">{f('notes')}</span>
        <textarea name="notes" maxLength={1500} rows={3} className={input} />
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
  )
}
