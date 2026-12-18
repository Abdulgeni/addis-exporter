import { getTranslations } from 'next-intl/server'
import { PageShell, pageMetadata } from '@/components/PageShell'
import { ButtonLink } from '@/components/ui'
import { CONTACT } from '@/lib/contact'

export const generateMetadata = pageMetadata('contact')

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'contactPage' })
  const subject = encodeURIComponent(t('subject'))
  return (
    <PageShell pageKey="contact" params={params}>
      <section aria-labelledby="details" className="max-w-xl">
        <h2 id="details" className="text-3xl">
          {t('details')}
        </h2>
        <dl className="mt-6 divide-y divide-black/10 card-tex rounded-2xl border border-black/10 bg-white">
          <div className="px-5 py-4">
            <dt className="text-sm text-muted">{t('address')}</dt>
            <dd className="mt-1 text-lg">{CONTACT.address}</dd>
          </div>
          <div className="px-5 py-4">
            <dt className="text-sm text-muted">{t('phone')}</dt>
            <dd className="mt-1 text-lg">
              <a href={CONTACT.phoneHref} className="underline underline-offset-4">
                {CONTACT.phone}
              </a>
            </dd>
          </div>
          <div className="px-5 py-4">
            <dt className="text-sm text-muted">{t('email')}</dt>
            <dd className="mt-1 text-lg">
              <a href={`mailto:${CONTACT.email}`} className="underline underline-offset-4">
                {CONTACT.email}
              </a>
            </dd>
          </div>
          <div className="px-5 py-4">
            <dt className="text-sm text-muted">{t('social')}</dt>
            <dd className="mt-1 text-lg">{CONTACT.socialHandle}</dd>
          </div>
        </dl>
        <div className="mt-8">
          <ButtonLink href={`mailto:${CONTACT.email}?subject=${subject}`}>{t('writeUs')}</ButtonLink>
        </div>
      </section>
    </PageShell>
  )
}
