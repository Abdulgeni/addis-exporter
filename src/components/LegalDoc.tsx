import { getTranslations } from 'next-intl/server'

type Section = { id: string; heading: string; paragraphs?: string[]; items?: string[]; after?: string }

/** A legal text from the messages file: a draft notice, a table of contents, then numbered sections with anchors. */
export async function LegalDoc({ doc }: { doc: 'privacy' | 'terms' }) {
  const t = await getTranslations('legal')
  const intro = t(`${doc}.intro`)
  const sections = t.raw(`${doc}.sections`) as Section[]
  return (
    <div className="mx-auto max-w-[760px] px-4 py-12 sm:px-[5vw]">
      <div role="note" className="mb-8 rounded-2xl border border-gold-d/60 bg-[#f7e9c8] p-5 text-[#3d2e0e]">
        <p className="font-medium">{t('draftTitle')}</p>
        <p className="mt-1">{t('draftText')}</p>
      </div>
      <p className="text-lg">{intro}</p>
      <p className="mt-2 text-sm text-black/65">{t('updated')}</p>
      <nav aria-labelledby="legal-toc" className="mt-8 card-tex rounded-2xl border border-black/10 bg-white p-5">
        <h2 id="legal-toc" className="text-lg">
          {t('contents')}
        </h2>
        <ol className="mt-3 grid gap-1">
          {sections.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="inline-flex min-h-6 items-center underline underline-offset-4">
                {i + 1}. {s.heading}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {sections.map((s, i) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="mt-10 scroll-mt-24">
          <h2 id={`${s.id}-h`} className="text-2xl">
            {i + 1}. {s.heading}
          </h2>
          {s.paragraphs?.map((p) => (
            <p key={p} className="mt-3">
              {p}
            </p>
          ))}
          {s.items ? (
            <ul className="mt-3 list-disc space-y-2 pl-6">
              {s.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          ) : null}
          {s.after ? <p className="mt-3">{s.after}</p> : null}
        </section>
      ))}
    </div>
  )
}
