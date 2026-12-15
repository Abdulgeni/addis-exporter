import { getTranslations, setRequestLocale } from 'next-intl/server'
import { ContentPage } from '@/components/ContentPage'
import { pageMetadata } from '@/components/PageShell'
import { QuoteForm } from '@/components/QuoteForm'
import { PHOTO } from '@/lib/media'

export const generateMetadata = pageMetadata('servicesLocal')

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('quote.hub')
  return (
    <ContentPage
      pageKey="servicesLocal"
      params={params}
      photos={[PHOTO.mill, PHOTO.localQc, PHOTO.packaging]}
      after={
        <section id="quote" aria-labelledby="quote-h" className="mt-16 max-w-[760px]">
          <h2 id="quote-h" className="text-[clamp(26px,3vw,40px)] leading-tight">
            {t('title')}
          </h2>
          <p className="mt-3 mb-6 text-lg">{t('lead')}</p>
          <QuoteForm types={['milling', 'storage', 'qc', 'ecotact']} defaultType="milling" />
          <p className="mt-4 text-sm text-black/70">{t('bagHint')}</p>
        </section>
      }
    />
  )
}
