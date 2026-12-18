import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PageShell, pageMetadata } from '@/components/PageShell'
import { ButtonLink, Photo } from '@/components/ui'
import { PHOTO } from '@/lib/media'

export const generateMetadata = pageMetadata('services')

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'servicesHub' })
  const cards = [
    { k: 'local', href: '/services/local', photo: PHOTO.mill },
    { k: 'international', href: '/services/international', photo: PHOTO.visits },
  ] as const
  return (
    <PageShell pageKey="services" params={params}>
      <div className="grid gap-8 md:grid-cols-2">
        {cards.map((c, i) => (
          <article key={c.k} className="overflow-hidden card-tex rounded-2xl border border-black/10 bg-white">
            <Photo photo={c.photo} sizes="(min-width: 768px) 600px, 100vw" priority={i === 0} />
            <div className="p-6">
              <h2 className="text-3xl">{t(`${c.k}.title`)}</h2>
              <p className="mt-3 text-lg">{t(`${c.k}.text`)}</p>
              <div className="mt-6">
                <ButtonLink href={c.href}>{t(`${c.k}.cta`)}</ButtonLink>
              </div>
            </div>
          </article>
        ))}
      </div>
    </PageShell>
  )
}
