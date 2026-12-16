import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import type { Photo as PhotoT } from '@/lib/media'

/** A responsive photo with its real size, so the page never jumps when it loads. */
export function Photo({
  photo,
  sizes = '(min-width: 1024px) 560px, 100vw',
  priority = false,
  className = '',
}: {
  photo: PhotoT
  sizes?: string
  priority?: boolean
  className?: string
}) {
  const img = (
    <img
      src={photo.src}
      alt={photo.alt}
      width={photo.w}
      height={photo.h}
      sizes={sizes}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      {...(priority ? { fetchPriority: 'high' as const } : {})}
      className={`h-auto w-full ${className}`}
    />
  )
  if (!photo.srcSmall) return img
  return (
    <picture>
      <source media="(max-width:700px)" srcSet={photo.srcSmall} width={photo.wSmall} height={photo.hSmall} />
      {img}
    </picture>
  )
}

/** Shown only on staging and preview builds: marks wording that still needs client or legal review. */
export function ReviewFlag({ children }: { children: ReactNode }) {
  if (process.env.NEXT_PUBLIC_SHOW_REVIEW_FLAGS !== '1') return null
  return (
    <p data-review-flag className="mt-3 rounded-lg border border-gold bg-[#fbf3de] px-3 py-2 text-sm text-[#5b4410]">
      <strong>For review: </strong>
      {children}
    </p>
  )
}

export function ButtonLink({
  href,
  children,
  tone = 'primary',
}: {
  href: string
  children: ReactNode
  tone?: 'primary' | 'ghost'
}) {
  const cls =
    tone === 'primary'
      ? 'bg-cherry text-white hover:opacity-90'
      : 'border border-roast/30 text-roast hover:border-cherry hover:text-cherry'
  const external = href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')
  const base = `inline-flex min-h-11 items-center rounded-full px-6 py-3 font-medium transition-colors ${cls}`
  return external ? (
    <a href={href} data-magnetic className={base} {...(href.startsWith('http') ? { rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  ) : (
    <Link href={href} data-magnetic className={base}>
      {children}
    </Link>
  )
}

export function Section({
  id,
  title,
  children,
  tone = 'light',
}: {
  id?: string
  title?: string
  children: ReactNode
  tone?: 'light' | 'dark'
}) {
  return (
    <section
      {...(id ? { id, 'aria-labelledby': `${id}-h` } : {})}
      className={tone === 'dark' ? 'bg-canopy text-mist' : ''}
    >
      <div data-reveal className="mx-auto max-w-[1240px] px-4 py-14 sm:px-[5vw] sm:py-20">
        {title ? (
          <h2 id={id ? `${id}-h` : undefined} className="mb-8 text-[clamp(28px,3.6vw,46px)] leading-tight">
            {title}
          </h2>
        ) : null}
        {children}
      </div>
    </section>
  )
}

export function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
      {items.map((x) => (
        <li key={x} className="flex gap-3">
          <span aria-hidden="true" className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-cherry" />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  )
}
