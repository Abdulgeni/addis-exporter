'use client'
import type React from 'react'
import { Link, usePathname } from '@/i18n/navigation'

export function NavLink({
  href,
  children,
  block = false,
}: {
  href: string
  children: React.ReactNode
  block?: boolean
}) {
  const path = usePathname()
  const active = href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`)
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`relative flex min-h-11 items-center whitespace-nowrap rounded-full px-2.5 transition-colors xl:px-1.5 2xl:px-2 hover:bg-mist/10 hover:text-gold-d ${
        block ? 'w-full' : ''
      } ${
        active
          ? "text-gold-d after:absolute after:inset-x-1.5 after:bottom-1.5 after:h-px after:bg-gold-d after:content-['']"
          : ''
      }`}
    >
      {children}
    </Link>
  )
}
