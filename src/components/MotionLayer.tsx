'use client'

import { useEffect } from 'react'
import { usePathname } from '@/i18n/navigation'

/**
 * Scroll reveals and magnetic buttons. Everything here is skipped for visitors who ask for reduced motion, and
 * nothing is hidden until this script runs, so the page is complete without JavaScript.
 */
export function MotionLayer() {
  const path = usePathname()

  // biome-ignore lint/correctness/useExhaustiveDependencies: run again after each navigation so new sections are observed
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: no-preference)')
    const root = document.documentElement
    if (!mq.matches) {
      root.classList.remove('motion-ok')
      return
    }
    root.classList.add('motion-ok')
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )
    const frame = requestAnimationFrame(() => {
      for (const el of document.querySelectorAll('[data-reveal]:not(.is-in)')) io.observe(el)
    })
    return () => {
      cancelAnimationFrame(frame)
      io.disconnect()
    }
  }, [path])

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)')
    if (!mq.matches) return
    let active: HTMLElement | null = null
    const move = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-magnetic]') ?? null
      if (active && active !== el) active.style.transform = ''
      active = el
      if (!el) return
      const r = el.getBoundingClientRect()
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height
      el.style.transform = `translate(${(dx * 8).toFixed(1)}px, ${(dy * 8).toFixed(1)}px)`
    }
    const leave = () => {
      if (active) active.style.transform = ''
      active = null
    }
    document.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', leave)
    return () => {
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      leave()
    }
  }, [])

  return <div aria-hidden="true" className="scroll-bar" />
}
