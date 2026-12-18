import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PageShell, pageMetadata } from '@/components/PageShell'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { getPosts } from '@/lib/journal'

export const generateMetadata = pageMetadata('journal')
// Articles come from the CMS, so this page is rendered on request and never frozen at build time.
export const dynamic = 'force-dynamic'

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations()
  const posts = await getPosts(locale as Locale)
  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: 'long' })
  return (
    <PageShell pageKey="journal" params={params}>
      {posts.length === 0 ? (
        <p className="text-lg">{t('journalPage.empty')}</p>
      ) : (
        <ul className="grid gap-8 md:grid-cols-2">
          {posts.map((p) => (
            <li key={p.slug} className="card-tex rounded-2xl border border-black/10 bg-white p-6">
              {p.publishedAt ? (
                <p className="text-sm text-black/65">
                  {t('journalPage.published', { date: fmt.format(new Date(p.publishedAt)) })}
                </p>
              ) : null}
              <h2 className="mt-2 text-2xl">{p.title}</h2>
              {p.excerpt ? <p className="mt-3 text-lg">{p.excerpt}</p> : null}
              <Link href={`/journal/${p.slug}`} className="mt-4 inline-block font-medium underline underline-offset-4">
                {t('journalPage.read')}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  )
}
