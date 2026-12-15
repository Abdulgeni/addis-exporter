import { getTranslations } from 'next-intl/server'
import { PageShell, pageMetadata } from '@/components/PageShell'
import { QuoteForm } from '@/components/QuoteForm'
import { TraceDemo } from '@/components/TraceDemo'

export const generateMetadata = pageMetadata('traceIq')

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const t = await getTranslations('traceDemo.request')
  return (
    <PageShell pageKey="traceIq" params={params}>
      <TraceDemo />
      <section id="quote" aria-labelledby="tq-quote-h" className="mt-16 max-w-[760px]">
        <h2 id="tq-quote-h" className="text-[clamp(26px,3vw,40px)] leading-tight">
          {t('title')}
        </h2>
        <p className="mt-3 mb-6 text-lg">{t('lead')}</p>
        <QuoteForm types={['trace-iq-unit']} allowAttachment={false} headingId="tq-quote-h" />
      </section>
    </PageShell>
  )
}
