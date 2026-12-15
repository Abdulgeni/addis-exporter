'use client'

import { useEffect } from 'react'

/** Lenis smooth scrolling for mouse and trackpad visitors. Skipped for touch, and for reduced motion. Loaded when the browser is idle. */
export function SmoothScroll() {
  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)')
    if (!mq.matches) return
    let lenis: { raf: (t: number) => void; destroy: () => void } | undefined
    let frame = 0
    let cancelled = false
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200))
    const handle = idle(async () => {
      const { default: Lenis } = await import('lenis')
      if (cancelled) return
      lenis = new Lenis({ lerp: 0.12, smoothWheel: true })
      const loop = (t: number) => {
        lenis?.raf(t)
        frame = requestAnimationFrame(loop)
      }
      frame = requestAnimationFrame(loop)
    })
    return () => {
      cancelled = true
      if (window.cancelIdleCallback && typeof handle === 'number') window.cancelIdleCallback(handle)
      cancelAnimationFrame(frame)
      lenis?.destroy()
    }
  }, [])
  return null
}
