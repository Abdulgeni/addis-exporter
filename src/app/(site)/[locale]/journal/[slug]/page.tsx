import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { JsonLd } from '@/components/JsonLd'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { getPost } from '@/lib/journal'
import { alternatesFor, articleLd, breadcrumbLd, socialFor } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const post = await getPost(locale as Locale, slug)
  if (!post) return {}
  const path = `/journal/${post.slug}`
  return {
    title: post.title,
    description: post.excerpt ?? undefined,
    alternates: alternatesFor(locale, path),
    ...socialFor({
      locale,
      path,
      title: post.title,
      description: post.excerpt ?? undefined,
      type: 'article',
      image: `/og/post/${post.slug}`,
    }),
  }
}

export default async function Article({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const post = await getPost(locale as Locale, slug)
  if (!post) notFound()
  const t = await getTranslations()
  const date = post.publishedAt
    ? new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(post.publishedAt))
    : null
  return (
    <article className="mx-auto max-w-[760px] px-4 py-14 sm:px-[5vw]">
      <JsonLd
        data={[
          articleLd(
            {
              title: post.title,
              description: post.excerpt,
              publishedAt: post.publishedAt,
              image: post.heroUrl,
              path: `/journal/${post.slug}`,
            },
            locale,
          ),
          breadcrumbLd(
            [
              { name: t('nav.home'), path: '/' },
              { name: t('pages.journal.title'), path: '/journal' },
              { name: post.title, path: `/journal/${post.slug}` },
            ],
            locale,
          ),
        ]}
      />
      <Link href="/journal" className="text-sm underline underline-offset-4">
        {t('journalPage.back')}
      </Link>
      <h1 className="mt-4 text-[clamp(32px,4.4vw,56px)] leading-tight">{post.title}</h1>
      {date ? <p className="mt-2 text-black/65">{t('journalPage.published', { date })}</p> : null}
      {post.heroUrl ? (
        <img src={post.heroUrl} alt={post.heroAlt ?? ''} className="mt-6 h-auto w-full rounded-2xl" />
      ) : null}
      <div className="prose-journal mt-8 text-lg leading-relaxed">
        {post.body ? <RichText data={post.body as never} /> : null}
      </div>
    </article>
  )
}
