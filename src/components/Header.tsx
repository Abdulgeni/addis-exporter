import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { PAGES } from '@/lib/pages'
import { SampleBoxLink } from './box/SampleBoxLink'
import { LanguageSwitcher } from './LanguageSwitcher'
import { NavLink } from './NavLink'
import { ThemeToggle } from './ThemeToggle'

export function Header() {
  const t = useTranslations()
  const nav = PAGES.filter((p) => p.nav)
  return (
    <header className="sticky top-0 z-30 border-b border-gold-d/15 bg-canopy/95 text-mist backdrop-blur">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-gold-d focus:px-3 focus:py-2 focus:text-canopy"
      >
        {t('common.skip')}
      </a>
      <div className="mx-auto flex max-w-[1340px] items-center gap-2 px-3 py-3 min-[400px]:gap-3 min-[400px]:px-4 sm:gap-6 sm:px-[5vw]">
        <Link href="/" aria-label={`${t('meta.siteName')}: ${t('nav.home')}`} className="shrink-0">
          <img
            src="/brand/logo-white.svg"
            alt={t('meta.siteName')}
            width={600}
            height={401}
            className="h-9 w-auto min-[400px]:h-10 sm:h-14"
          />
        </Link>
        <nav aria-label="Main" className="hidden flex-1 justify-center gap-5 text-[15px] lg:flex">
          {nav.map((p) => (
            <NavLink key={p.key} href={p.path}>
              {t(`nav.${p.key}`)}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 min-[400px]:gap-2 sm:gap-3 lg:ml-0">
          <SampleBoxLink />
          <LanguageSwitcher />
          <ThemeToggle className="hidden min-[420px]:grid" />
          <details className="relative lg:hidden">
            <summary className="cursor-pointer list-none rounded-full border border-mist/40 px-2.5 py-2 text-sm min-[400px]:px-3 sm:px-4">
              {t('common.menu')}
            </summary>
            <nav
              aria-label="Mobile"
              className="absolute right-0 mt-2 grid min-w-56 gap-1 rounded-2xl bg-canopy-2 p-3 shadow-xl"
            >
              {nav.map((p) => (
                <NavLink key={p.key} href={p.path}>
                  {t(`nav.${p.key}`)}
                </NavLink>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  )
}
