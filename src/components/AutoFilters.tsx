'use client'
import { type ReactNode, useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter } from '@/i18n/navigation'

/**
 * The offer-list filters, applied as they are changed instead of waiting for a button.
 *
 * It stays a real GET form, so the address bar still holds the filters and the page still works with no JavaScript:
 * the Apply button is only hidden once this has mounted. A tick box or the sort order applies at once; typing in the
 * score waits until the typing stops, so the list is not re-fetched on every keystroke. Navigation is a replace
 * without scrolling, so the page does not jump and the field you are using keeps focus.
 */
export function AutoFilters({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  const form = useRef<HTMLFormElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const router = useRouter()
  const path = usePathname()
  const [pending, start] = useTransition()
  const [live, setLive] = useState(false)

  useEffect(() => {
    setLive(true)
    return () => clearTimeout(timer.current)
  }, [])

  const apply = (wait: number) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const el = form.current
      if (!el) return
      const query = new URLSearchParams()
      for (const [key, value] of new FormData(el).entries()) {
        if (typeof value === 'string' && value !== '') query.append(key, value)
      }
      const search = query.toString()
      start(() => {
        router.replace(search ? `${path}?${search}` : path, { scroll: false })
      })
    }, wait)
  }

  return (
    <form
      ref={form}
      method="get"
      aria-label={label}
      aria-busy={pending || undefined}
      data-live={live ? 'on' : undefined}
      className={className}
      onChange={(event) => {
        const target = event.target as unknown as { type?: string }
        const typed = target.type === 'number' || target.type === 'text'
        apply(typed ? 450 : 0)
      }}
    >
      {children}
    </form>
  )
}
