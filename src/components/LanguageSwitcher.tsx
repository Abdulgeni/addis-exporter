'use client'
import { useLocale, useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

// Keep this string whole: Tailwind reads class names from source text, so it must not be glued to a template expression.
const CHIP = 'px-1.5 py-2 min-[400px]:px-2 sm:px-3 aria-[current=true]:bg-gold-d aria-[current=true]:text-canopy'
// Short in the bar, so the main navigation keeps its room in every language. The full name is read out instead.
const SHORT: Record<string, string> = { en: 'EN', am: '\u12A0\u121B', om: 'OM' }
const FULL: Record<string, string> = { en: 'English', am: '\u12A0\u121B\u122D\u129B', om: 'Oromoo' }

export function LanguageSwitcher() {
  const locale = useLocale()
  const path = usePathname()
  const t = useTranslations('common')
  return (
    <nav
      aria-label={t('language')}
      className="flex overflow-hidden rounded-full border border-gold-d/50 text-xs min-[400px]:text-sm"
    >
      {routing.locales.map((l) => (
        <Link
          key={l}
          href={path}
          locale={l}
          lang={l}
          hrefLang={l}
          aria-current={l === locale ? 'true' : undefined}
          className={l === 'am' ? `${CHIP} ethiopic-system` : CHIP}
        >
          {/* The short form is what you see; the full name is what is announced. The visible text is hidden from
              assistive tech, so the two never have to match. */}
          <span aria-hidden="true">{SHORT[l]}</span>
          <span className="sr-only">{FULL[l]}</span>
        </Link>
      ))}
    </nav>
  )
}
