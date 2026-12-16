import { OriginMap } from '@/components/home/OriginMap'
import { PageShell, pageMetadata } from '@/components/PageShell'
import { Link } from '@/i18n/navigation'
import { SITES } from '@/lib/sites'

export const generateMetadata = pageMetadata('sites')

const GERA = SITES.filter((s) => s.place.includes('Gera')).map((s) => s.name)
const SOUTH = SITES.filter((s) => !s.place.includes('Gera')).map((s) => s.name)

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return (
    <PageShell pageKey="sites" params={params}>
      <div className="mb-14">
        <OriginMap geraSites={GERA} southSites={SOUTH} heading="h2" />
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SITES.map((s) => (
          <li key={s.slug}>
            <Link
              href={`/sites/${s.slug}`}
              className="group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-canopy text-mist"
            >
              <img
                src={`/media/${s.image}.webp`}
                alt=""
                width={880}
                height={1100}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-canopy/95 via-canopy/80 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-6">
                <span className="text-sm text-gold-d">{s.kind}</span>
                <span className="mt-1 block font-serif text-3xl">{s.name}</span>
                <span className="text-sm text-mist/80">{s.place}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  )
}
