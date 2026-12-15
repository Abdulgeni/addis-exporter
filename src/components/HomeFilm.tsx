'use client'

import { useEffect, useRef, useState } from 'react'

export type FilmChapter = {
  id: string
  kicker: string
  title: string
  text: string
  src: string
  srcSmall: string
  w: number
  h: number
  wSmall: number
  hSmall: number
  alt: string
}

type Props = {
  title: string
  intro: string
  chapters: FilmChapter[]
  chapterLabel: string // "Chapter {n} of {total}" with the placeholders left in
  deviceLabel: string
}

/**
 * The home film: seven real photos, one per step from origin to cup.
 * Without JavaScript, on small screens, or when the visitor asks for reduced motion, it is a plain stacked list.
 * Otherwise GSAP ScrollTrigger pins the section and cross-fades the chapters as the visitor scrolls.
 * GSAP is loaded on demand so it never competes with the first paint.
 */
export function HomeFilm({ title, intro, chapters, chapterLabel, deviceLabel }: Props) {
  const root = useRef<HTMLElement>(null)
  // Pictures after the first are fetched only when their slide is within a short distance of the screen.
  // That keeps the hero photo first in line on slow phones. Without JavaScript, a <noscript> copy is used.
  const [near, setNear] = useState<boolean[]>(() => chapters.map(() => false))

  useEffect(() => {
    const el = root.current
    if (!el || !('IntersectionObserver' in window)) {
      setNear(chapters.map(() => true))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          const i = Number((e.target as HTMLElement).dataset.index)
          setNear((prev) => (prev[i] ? prev : prev.map((v, k) => (k === i ? true : v))))
          io.unobserve(e.target)
        }
      },
      { rootMargin: '350px 0px' },
    )
    for (const slide of el.querySelectorAll('[data-chapter]')) io.observe(slide)
    return () => io.disconnect()
  }, [chapters])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const mq = window.matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)')
    let revert: (() => void) | undefined
    let alive = true

    const stop = () => {
      revert?.()
      revert = undefined
      el.classList.remove('is-film')
      const v = el.querySelector('video')
      if (v) {
        v.pause()
        v.controls = true
      }
    }

    const start = async () => {
      if (!mq.matches) return
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      if (!alive || !mq.matches) return
      gsap.registerPlugin(ScrollTrigger)
      const slides = gsap.utils.toArray<HTMLElement>('[data-chapter]', el)
      const dots = gsap.utils.toArray<HTMLElement>('[data-dot]', el)
      const stage = el.querySelector<HTMLElement>('[data-stage]')
      const video = el.querySelector<HTMLVideoElement>('video')
      if (!stage || slides.length < 2) return
      el.classList.add('is-film')
      if (video) video.controls = false
      const ctx = gsap.context(() => {
        gsap.set(slides, { autoAlpha: 0 })
        gsap.set(slides[0], { autoAlpha: 1 })
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: stage,
            start: 'top top',
            end: () => `+=${Math.round(window.innerHeight * 0.85 * (slides.length - 1))}`,
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const i = Math.round(self.progress * (slides.length - 1))
              dots.forEach((d, k) => {
                if (k === i) d.setAttribute('aria-current', 'step')
                else d.removeAttribute('aria-current')
              })
              if (video) {
                const onSea = slides[i]?.contains(video)
                if (onSea && video.paused) void video.play().catch(() => {})
                if (!onSea && !video.paused) video.pause()
              }
            },
          },
        })
        for (let i = 1; i < slides.length; i++) {
          const at = i - 1
          tl.to(slides[i - 1], { autoAlpha: 0, duration: 0.2 }, at + 0.62)
          tl.fromTo(slides[i], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, at + 0.7)
          tl.fromTo(
            slides[i].querySelector('img'),
            { scale: 1.07 },
            { scale: 1, duration: 1, ease: 'power1.out' },
            at + 0.65,
          )
        }
        tl.to({}, { duration: 0.35 }) // a short rest on the last chapter
        dots[0]?.setAttribute('aria-current', 'step')
      }, el)
      revert = () => {
        ctx.revert()
        gsap.set(slides, { clearProps: 'all' })
      }
    }

    void start()
    const onChange = () => {
      stop()
      void start()
    }
    mq.addEventListener('change', onChange)
    return () => {
      alive = false
      mq.removeEventListener('change', onChange)
      stop()
    }
  }, [])

  return (
    <section ref={root} aria-labelledby="film-h" className="film bg-canopy text-mist">
      <div className="mx-auto max-w-[1240px] px-4 pt-16 pb-8 sm:px-[5vw] sm:pt-24">
        <h2 id="film-h" className="text-[clamp(30px,4vw,56px)] leading-tight">
          {title}
        </h2>
        <p className="mt-4 max-w-[60ch] text-lg text-mist/85">{intro}</p>
      </div>
      <div data-stage className="film-stage">
        <ol className="film-list">
          {chapters.map((c, i) => (
            <li
              key={c.id}
              data-chapter
              data-index={i}
              className="film-slide"
              aria-label={chapterLabel.replace('{n}', String(i + 1)).replace('{total}', String(chapters.length))}
            >
              <figure
                className="film-fig"
                style={{ '--ar': `${c.w} / ${c.h}`, '--ars': `${c.wSmall} / ${c.hSmall}` } as React.CSSProperties}
              >
                {near[i] ? (
                  <Pic c={c} />
                ) : (
                  <>
                    <span className="film-ph" aria-hidden="true" />
                    <noscript>
                      <Pic c={c} />
                    </noscript>
                  </>
                )}
                {c.id === 'sea' ? (
                  <video
                    className="film-device"
                    muted
                    loop
                    playsInline
                    preload="none"
                    controls
                    poster={near[i] ? '/media/traceiq-poster.webp' : undefined}
                    aria-label={deviceLabel}
                  >
                    <source src="/media/traceiq-loop.webm" type="video/webm" />
                    <source src="/media/traceiq-loop.mp4" type="video/mp4" />
                  </video>
                ) : null}
              </figure>
              <div className="film-caption">
                <p className="text-sm uppercase tracking-[0.14em] text-gold-d">{c.kicker}</p>
                <h3 className="mt-2 text-[clamp(26px,3.4vw,46px)] leading-tight">{c.title}</h3>
                <p className="mt-3 max-w-[52ch] text-lg text-mist/90">{c.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="film-dots" aria-hidden="true">
          {chapters.map((c) => (
            <span key={c.id} data-dot />
          ))}
        </div>
      </div>
    </section>
  )
}

function Pic({ c }: { c: FilmChapter }) {
  return (
    <picture>
      <source media="(max-width:700px)" srcSet={c.srcSmall} width={c.wSmall} height={c.hSmall} />
      <img src={c.src} alt={c.alt} width={c.w} height={c.h} loading="lazy" decoding="async" />
    </picture>
  )
}
