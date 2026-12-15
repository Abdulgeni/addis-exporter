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
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { SmoothScroll } from '@/components/SmoothScroll'
import { routing } from '@/i18n/routing'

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
    <html lang={locale}>
      <body className="min-h-screen">
        <NextIntlClientProvider>
          <Header />
          <main id="main">
            {locale !== 'en' ? (
              <p role="note" className="bg-[#f7e9c8] px-4 py-2 text-sm text-[#3d2e0e] sm:px-[5vw]">
                {t('placeholderNotice', { language: t(`languages.${locale}`) })}
              </p>
            ) : null}
            {children}
          </main>
          <Footer />
          <SmoothScroll />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
