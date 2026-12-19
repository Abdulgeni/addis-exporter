import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { PAGES } from '@/lib/pages'
import { SampleBoxLink } from './box/SampleBoxLink'
import { LanguageSwitcher } from './LanguageSwitcher'
import { MobileMenu } from './MobileMenu'
import { NavLink } from './NavLink'
import { ThemeToggle } from './ThemeToggle'

export function Header() {
  const t = useTranslations()
  const nav = PAGES.filter((p) => p.nav)
  return (
    <header className="sticky top-0 z-40 bg-canopy/80 text-mist shadow-lg shadow-black/10 backdrop-blur-xl backdrop-saturate-150">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-gold-d focus:px-3 focus:py-2 focus:text-canopy"
      >
        {t('common.skip')}
      </a>
      <div className="mx-auto flex max-w-[1340px] items-center gap-2 px-3 py-3 min-[400px]:gap-3 min-[400px]:px-4 sm:gap-6 sm:px-[5vw] xl:gap-3 2xl:max-w-[1560px] 2xl:px-8">
        <Link href="/" aria-label={`${t('meta.siteName')}: ${t('nav.home')}`} className="shrink-0">
          <img
            src="/brand/logo-white.svg"
            alt={t('meta.siteName')}
            width={600}
            height={401}
            className="h-9 w-auto min-[400px]:h-10 sm:h-14"
          />
        </Link>
        <nav
          aria-label="Main"
          className="hidden min-w-0 flex-1 justify-center gap-0 text-sm xl:flex 2xl:gap-0.5 2xl:text-[15px]"
        >
          {nav.map((p) => (
            <NavLink key={p.key} href={p.path}>
              {t(`nav.${p.key}`)}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 min-[400px]:gap-2 sm:gap-3 xl:ml-0">
          <SampleBoxLink />
          <LanguageSwitcher />
          <ThemeToggle className="hidden min-[420px]:grid" />
          <Link
            href="/portal"
            className="hidden min-h-11 items-center rounded-full border border-gold-d/50 px-4 text-sm text-gold-d transition-colors hover:bg-gold-d hover:text-canopy 2xl:inline-flex"
          >
            {t('nav.portal')}
          </Link>
          <div className="xl:hidden">
            <MobileMenu label={t('common.menu')}>
              <nav aria-label="Mobile" className="grid gap-0.5">
                {nav.map((p) => (
                  <NavLink key={p.key} href={p.path} block>
                    {t(`nav.${p.key}`)}
                  </NavLink>
                ))}
                <span aria-hidden="true" className="my-1 block h-px bg-gold-d/20" />
                <NavLink href="/portal" block>
                  {t('nav.portal')}
                </NavLink>
              </nav>
              <div className="flex items-center justify-between px-3 py-1 min-[420px]:hidden">
                <span className="text-sm text-mist/70">{t('theme.dark')}</span>
                <ThemeToggle />
              </div>
            </MobileMenu>
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="hairline h-px" />
    </header>
  )
}
