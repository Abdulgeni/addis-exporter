import Image from 'next/image'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Copy } from '@/components/Copy'
import { PageShell, pageMetadata } from '@/components/PageShell'
import { VisitForm } from '@/components/VisitForm'
import { PHOTO } from '@/lib/media'

export const generateMetadata = pageMetadata('visits')

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('visit.how')
  const steps = t.raw('steps') as string[]
  const photo = PHOTO.visits
  return (
    <PageShell pageKey="visits" params={params}>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <section aria-labelledby="how-h">
          <Image
            src={photo.src}
            width={photo.w}
            height={photo.h}
            alt={photo.alt}
            sizes="(min-width: 1024px) 40vw, 100vw"
            priority
            quality={55}
            className="h-auto w-full rounded-2xl"
          />
          <h2 id="how-h" className="mt-8 text-2xl">
            {t('title')}
          </h2>
          <ol className="mt-4 grid gap-3">
            {steps.map((s, i) => (
              <li key={s} className="flex gap-3">
                <span aria-hidden="true" className="font-mono text-roast">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6">{t('time')}</p>
          <p className="mt-3 text-sm text-black/70">
            <Copy>{t('hours')}</Copy>
          </p>
        </section>
        <VisitForm />
      </div>
    </PageShell>
  )
}
