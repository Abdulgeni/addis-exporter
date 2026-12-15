'use client'

import { useTranslations } from 'next-intl'
import { useEffect } from 'react'
import { Link } from '@/i18n/navigation'
import { CONTACT } from '@/lib/contact'

// The page people see when something breaks on the server or in a page. It tells them what to do, never shows a
// stack trace, and shows the short reference Next.js gives so support can find the matching entry in the error log.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('errorPage')
  useEffect(() => {
    // Reports to Sentry only when it was built in; the SDK is not loaded otherwise.
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) import('@sentry/nextjs').then((s) => s.captureException(error))
  }, [error])
  return (
    <section className="mx-auto grid max-w-[760px] gap-5 px-4 py-24 sm:px-[5vw]">
      <h1 className="text-[clamp(34px,5vw,56px)] leading-tight">{t('title')}</h1>
      <p className="text-lg">{t('text')}</p>
      <p>
        <a href={`mailto:${CONTACT.email}`} className="underline underline-offset-4">
          {CONTACT.email}
        </a>
        {error.digest ? (
          <span className="ml-3 text-sm text-black/65">
            {t('ref')}: <span className="font-mono">{error.digest}</span>
          </span>
        ) : null}
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="min-h-11 rounded-full bg-canopy px-6 py-2 font-medium text-mist"
        >
          {t('retry')}
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-full border border-canopy px-6 py-2 font-medium"
        >
          {t('home')}
        </Link>
      </div>
    </section>
  )
}
