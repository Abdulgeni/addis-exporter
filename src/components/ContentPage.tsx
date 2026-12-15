import { getTranslations } from 'next-intl/server'
import type { Photo as PhotoT } from '@/lib/media'
import type { PageKey } from '@/lib/pages'
import { PageShell } from './PageShell'
import { BulletList, ButtonLink, Photo, ReviewFlag } from './ui'

type Sec = { title: string; text?: string; points?: string[]; review?: string }
type Action = { label: string; to: string }

/** A marketing page built from messages: intro paragraphs, titled sections (optionally with a photo) and buttons. */
export async function ContentPage({
  pageKey,
  params,
  photos = [],
  externalLink,
  after,
}: {
  pageKey: PageKey
  params: Promise<{ locale: string }>
  photos?: (PhotoT | null)[]
  externalLink?: { href: string; label: string }
  /** Extra content shown after the sections and before the buttons (the quote form on the services page). */
  after?: React.ReactNode
}) {
  const { locale } = await params
  const t = await getTranslations({ locale })
  const intro = t.raw(`content.${pageKey}.intro`) as string[]
  const sections = t.raw(`content.${pageKey}.sections`) as Sec[]
  const actions = t.raw(`content.${pageKey}.actions`) as Action[]
  const firstPhoto = sections.findIndex((_, i) => Boolean(photos[i]))
  return (
    <PageShell pageKey={pageKey} params={params}>
      <div>
        {intro.map((p) => (
          <p key={p} className="mb-4 max-w-[68ch] text-lg">
            {p}
          </p>
        ))}
      </div>
      {sections.map((s, i) => {
        const photo = photos[i]
        return (
          <section key={s.title} aria-labelledby={`s${i}`} className="mt-16 grid items-center gap-10 lg:grid-cols-2">
            <div className={photo && i % 2 === 1 ? 'lg:order-2' : ''}>
              <h2 id={`s${i}`} className="text-[clamp(26px,3vw,40px)] leading-tight">
                {s.title}
              </h2>
              {s.text ? <p className="mt-4 max-w-[60ch] text-lg">{s.text}</p> : null}
              {s.points ? <BulletList items={s.points} /> : null}
              {s.review ? <ReviewFlag>{s.review}</ReviewFlag> : null}
            </div>
            {photo ? (
              <div className={`overflow-hidden rounded-2xl ${i % 2 === 1 ? 'lg:order-1' : ''}`}>
                <Photo photo={photo} priority={i === firstPhoto} />
              </div>
            ) : null}
          </section>
        )
      })}
      {after}
      <div className="mt-16 flex flex-wrap gap-3">
        {actions.map((a, i) => (
          <ButtonLink key={a.to} href={a.to} tone={i === 0 ? 'primary' : 'ghost'}>
            {a.label}
          </ButtonLink>
        ))}
        {externalLink ? (
          <ButtonLink href={externalLink.href} tone="ghost">
            {externalLink.label}
          </ButtonLink>
        ) : null}
      </div>
    </PageShell>
  )
}
