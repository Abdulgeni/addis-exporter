import '@fontsource-variable/fraunces'
import '@fontsource-variable/inter'
import './(site)/globals.css'
import type { Metadata } from 'next'

// Next draws this page whenever an address matches nothing, or a page cannot be found. It stands on its own (own <html>,
// so a language tag and a main landmark) because the language layout is not available when it runs. Plain English,
// with a link into each language.
export const metadata: Metadata = {
  title: 'Page not found | Addis Exporter',
  robots: { index: false, follow: true },
}

const HOMES = [
  { href: '/en', lang: 'en', label: 'English' },
  { href: '/am', lang: 'am', label: 'አማርኛ' },
  { href: '/om', lang: 'om', label: 'Afaan Oromoo' },
]

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="bg-canopy px-4 py-3 sm:px-[5vw]">
          <a href="/en" aria-label="Addis Exporter: home">
            <img src="/brand/logo-white.svg" alt="Addis Exporter" width={600} height={401} className="h-10 w-auto" />
          </a>
        </header>
        <main id="main" className="mx-auto max-w-[1240px] px-4 py-24 sm:px-[5vw]">
          <h1 className="text-5xl">Page not found</h1>
          <p className="mt-4">The page you asked for does not exist or has moved. Choose a language to start again:</p>
          <ul className="mt-6 flex flex-wrap gap-3">
            {HOMES.map((h) => (
              <li key={h.href}>
                <a
                  href={h.href}
                  lang={h.lang}
                  className="inline-flex min-h-11 items-center rounded-full bg-canopy px-5 py-2 text-mist"
                >
                  {h.label}
                </a>
              </li>
            ))}
          </ul>
        </main>
      </body>
    </html>
  )
}
