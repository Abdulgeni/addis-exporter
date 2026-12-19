'use client'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { usePathname } from '@/i18n/navigation'

/**
 * The small-screen menu. It replaced a <details> element, which needed two taps to close on a phone: the first tap
 * only moved focus, so the second one did the closing. Here the button and the panel sit inside one element, so a tap
 * on the button is never treated as a tap outside, and one tap always toggles.
 */
export function MobileMenu({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const path = usePathname()

  // a new page means the menu has done its job
  // biome-ignore lint/correctness/useExhaustiveDependencies: the point is to close whenever the path changes
  useEffect(() => {
    setOpen(false)
  }, [path])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    const onDown = (e: Event) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  return (
    <div ref={wrap} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 items-center gap-2 rounded-full border border-mist/35 px-3 text-sm transition-colors hover:border-gold-d/70 hover:text-gold-d min-[400px]:px-4"
      >
        <span className="grid gap-[3px]" aria-hidden="true">
          <span
            className={`block h-px w-4 bg-current transition-transform ${open ? 'translate-y-[4px] rotate-45' : ''}`}
          />
          <span className={`block h-px w-4 bg-current transition-opacity ${open ? 'opacity-0' : ''}`} />
          <span
            className={`block h-px w-4 bg-current transition-transform ${open ? '-translate-y-[4px] -rotate-45' : ''}`}
          />
        </span>
        {label}
      </button>
      <div
        id={id}
        hidden={!open}
        className="absolute right-0 z-50 mt-3 grid min-w-64 gap-0.5 rounded-2xl border border-gold-d/20 bg-canopy-2 p-2 shadow-2xl shadow-black/40 backdrop-blur-xl"
      >
        {children}
      </div>
    </div>
  )
}
