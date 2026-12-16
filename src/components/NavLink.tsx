'use client'
import type React from 'react'
import { Link, usePathname } from '@/i18n/navigation'

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname()
  const active = href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`)
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className="whitespace-nowrap rounded px-1 py-1.5 hover:text-gold-d aria-[current=page]:text-gold-d aria-[current=page]:underline aria-[current=page]:underline-offset-8"
    >
      {children}
    </Link>
  )
}
