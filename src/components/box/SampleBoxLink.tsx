'use client'

import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useSampleBox } from './store'

/** Header link with the number of samples in the box. The number appears after the page loads. */
export function SampleBoxLink() {
  const t = useTranslations('nav')
  const n = useSampleBox().length
  return (
    <Link
      href="/sample-box"
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-mist/40 px-2.5 py-2 text-sm min-[400px]:px-3 sm:px-4"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="2xl:hidden"
      >
        <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z M3 7.5 12 12l9-4.5 M12 12v9" />
      </svg>
      <span className="sr-only 2xl:not-sr-only">{t('sampleBox')}</span>
      {n > 0 ? <span className="rounded-full bg-gold-d px-2 text-canopy">{n}</span> : null}
    </Link>
  )
}
