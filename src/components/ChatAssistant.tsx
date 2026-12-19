'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState } from 'react'
import { Copy } from '@/components/Copy'
import { Link } from '@/i18n/navigation'
import { type Action, FALLBACK, intentById, matchIntent, QUICK } from '@/lib/assistant'
import { CONTACT } from '@/lib/contact'

type Msg = { id: number; from: 'me' | 'guide'; text: string; actions: Action[] }

/**
 * A guided assistant: buttons plus a small keyword matcher over the site's own facts. No AI service, no network call,
 * nothing stored. It is a non-modal dialog, so the page behind stays usable; Escape closes it and returns focus.
 */
export function ChatAssistant() {
  const t = useTranslations('assistant')
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const launcher = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const next = useRef(1)
  const titleId = useId()

  const say = (from: Msg['from'], body: string, actions: Action[] = []) =>
    setMsgs((m) => [...m, { id: next.current++, from, text: body, actions }])

  const reply = (intentId: string, asked?: string) => {
    const intent = intentById(intentId)
    setMsgs((m) => [
      ...m,
      ...(asked ? [{ id: next.current++, from: 'me' as const, text: asked, actions: [] }] : []),
      { id: next.current++, from: 'guide' as const, text: t(`a.${intent.id}`), actions: intent.actions },
    ])
  }

  const ask = (e: React.FormEvent) => {
    e.preventDefault()
    const q = text.trim()
    if (!q) return
    setText('')
    const hit = matchIntent(q) ?? FALLBACK
    reply(hit.id, q)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: say() only appends; the greeting is added once, on first open
  useEffect(() => {
    if (open && msgs.length === 0) say('guide', t('a.hello'))
    if (open) input.current?.focus()
  }, [open])

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll to the newest message whenever the list changes
  useEffect(() => {
    const el = log.current
    if (el) el.scrollTop = el.scrollHeight
  }, [msgs])

  const close = () => setOpen(false)

  // Focus goes back to the launcher button after the panel closes.
  const wasOpen = useRef(false)
  useEffect(() => {
    if (wasOpen.current && !open) launcher.current?.focus()
    wasOpen.current = open
  }, [open])

  const actionNode = (a: Action) => {
    const cls =
      'inline-flex min-h-11 items-center rounded-full border border-roast/40 px-4 py-2 text-sm font-medium hover:border-cherry hover:text-cherry'
    if (a.kind === 'mail')
      return (
        <a key="mail" href={`mailto:${CONTACT.email}`} className={cls}>
          {t('email')}
        </a>
      )
    if (a.kind === 'tel')
      return (
        <a key="tel" href={CONTACT.phoneHref} className={cls}>
          {t('call')} · {CONTACT.phone}
        </a>
      )
    return (
      <Link key={a.href} href={a.href} onClick={() => setOpen(false)} className={cls}>
        {t(`links.${a.label}`)}
      </Link>
    )
  }

  return (
    <aside aria-label={t('title')}>
      {open ? (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          onKeyDown={(e) => {
            if (e.key === 'Escape') close()
          }}
          className="chat-in fixed right-3 bottom-3 z-40 flex max-h-[min(640px,calc(100svh-1.5rem))] w-[min(400px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-black/10 bg-white text-ink shadow-2xl sm:right-5 sm:bottom-5"
          data-chat
        >
          <header className="flex items-center gap-3 bg-canopy px-4 py-3 text-mist">
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-gold-d text-canopy">
              <CupIcon />
            </span>
            <p id={titleId} className="flex-1 text-lg font-medium">
              {t('title')}
            </p>
            <button
              type="button"
              onClick={() => setMsgs([])}
              className="rounded-full px-3 py-2 text-sm text-gold-d hover:underline"
            >
              {t('reset')}
            </button>
            <button
              type="button"
              onClick={close}
              aria-label={t('close')}
              className="grid size-9 place-items-center rounded-full border border-gold-d/50 text-mist hover:border-gold-d"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </header>

          <div
            ref={log}
            role="log"
            aria-live="polite"
            aria-label={t('title')}
            className="grid flex-1 content-start gap-3 overflow-y-auto p-4"
          >
            <p className="text-sm text-black/65">{t('intro')}</p>
            {msgs.map((m) => (
              <div key={m.id} className={m.from === 'me' ? 'justify-self-end' : 'justify-self-start'}>
                <p className="sr-only">{m.from === 'me' ? t('you') : t('guide')}</p>
                <p
                  className={`max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-3 ${
                    m.from === 'me' ? 'ml-auto bg-canopy text-mist' : 'bg-bean-2 text-ink'
                  }`}
                >
                  <Copy>{m.text}</Copy>
                </p>
                {m.actions.length ? <div className="mt-2 flex flex-wrap gap-2">{m.actions.map(actionNode)}</div> : null}
              </div>
            ))}
          </div>

          <div className="border-t border-black/10 p-3">
            <p className="mb-2 text-sm font-medium">{t('quick')}</p>
            <ul className="flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <li key={q.id}>
                  <button
                    type="button"
                    onClick={() => reply(q.id, t(`chips.${q.chip}`))}
                    className="min-h-11 rounded-full bg-bean-2 px-4 py-2 text-sm font-medium hover:bg-gold-d hover:text-canopy"
                  >
                    {t(`chips.${q.chip}`)}
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={ask} className="mt-3 flex gap-2">
              <label className="flex-1">
                <span className="sr-only">{t('placeholder')}</span>
                <input
                  ref={input}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t('placeholder')}
                  maxLength={200}
                  autoComplete="off"
                  className="min-h-11 w-full rounded-full border border-black/30 bg-white px-4 py-2"
                />
              </label>
              <button
                type="submit"
                className="min-h-11 rounded-full bg-cherry px-5 py-2 font-medium text-white hover:opacity-90"
              >
                {t('send')}
              </button>
            </form>
            <p className="mt-2 text-xs text-black/65">{t('privacy')}</p>
          </div>
        </section>
      ) : null}

      {open ? null : (
        <button
          ref={launcher}
          type="button"
          data-magnetic
          aria-expanded={false}
          aria-label={t('open')}
          onClick={() => setOpen(true)}
          className="fixed right-3 bottom-3 z-40 inline-flex min-h-14 items-center gap-2 rounded-full bg-cherry px-4 font-medium text-white shadow-xl hover:opacity-90 sm:right-5 sm:bottom-5"
        >
          <CupIcon />
          <span className="hidden sm:inline">{t('openShort')}</span>
        </button>
      )}
    </aside>
  )
}

function CupIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 9h12v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Zm12 1h1.5a2.5 2.5 0 0 1 0 5H16"
      />
      <path strokeLinecap="round" d="M8 3c0 1.5 1.5 1.5 1.5 3M12 3c0 1.5 1.5 1.5 1.5 3" />
    </svg>
  )
}
