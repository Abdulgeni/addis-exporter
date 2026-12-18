import '@fontsource-variable/fraunces'
import '@fontsource-variable/inter'
import '@fontsource-variable/noto-sans-ethiopic'
import '@fontsource-variable/noto-serif-ethiopic'
import '../globals.css'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type React from 'react'
import { ChatAssistant } from '@/components/ChatAssistant'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { MotionLayer } from '@/components/MotionLayer'
import { SmoothScroll } from '@/components/SmoothScroll'
import { routing } from '@/i18n/routing'

const THEME_SCRIPT =
  "try{var t=localStorage.getItem('ae-theme');if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}"

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'meta' })
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
    title: { default: `${t('siteName')} | ${t('tagline')}`, template: `%s | ${t('siteName')}` },
    description: t('description'),
    icons: { icon: [{ url: '/brand/favicon.svg', type: 'image/svg+xml' }] },
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const t = await getTranslations('common')
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        {/* Sets the colour theme before the first paint so a dark-mode visitor never sees a light flash. */}
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string with no user input */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen">
        <NextIntlClientProvider>
          <Header />
          <main id="main">
            {locale !== 'en' ? (
              <p role="note" className="bg-[#f3e7c3] px-4 py-2 text-sm text-[#2b2512] sm:px-[5vw]">
                {t('placeholderNotice', { language: t(`languages.${locale}`) })}
              </p>
            ) : null}
            {children}
          </main>
          <Footer />
          <ChatAssistant />
          <div aria-hidden="true" className="page-tex" />
          <MotionLayer />
          <SmoothScroll />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
