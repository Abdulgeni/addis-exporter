'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

const KEY = 'ae-theme'

/** Light and dark follow the visitor's device by default; this button stores a personal choice on this device only. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const t = useTranslations('theme')
  const [dark, setDark] = useState(false)
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === 'dark')
  }, [])
  const flip = () => {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // Private mode: the choice lasts for this page view only.
    }
    setDark(!dark)
  }
  return (
    <button
      type="button"
      onClick={flip}
      aria-pressed={dark}
      aria-label={t('dark')}
      className={`grid size-9 shrink-0 place-items-center rounded-full border border-gold-d/50 text-mist hover:border-gold-d ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path
              strokeLinecap="round"
              d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"
            />
          </>
        ) : (
          <path strokeLinejoin="round" d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" />
        )}
      </svg>
    </button>
  )
}
