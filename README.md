# Addis Exporter - website prototype

Prototype of the new addisexporter.com: a B2B platform for international coffee buyers and
Ethiopian producers. Static HTML + vanilla JavaScript, no framework. Phase 2 of the plan
(design prototype); the production build moves to Next.js + Payload CMS in Phase 4.

## Status

- Phase 2 prototype (approved): `/prototype`
- Phase 3 plan (approved): `docs/PHASE-3-PLAN.md`
- Phase 4, module M1 (this build): Next.js 16.5 + Payload 3.96 multi-page app with English, Amharic and
  Afaan Oromoo routes, the original logo, Biome, Vitest, Playwright and CI.

## Requirements

- Node.js 26 LTS (26.13.1 or newer) from nodejs.org
- pnpm 12.29 (`npm install -g pnpm@12.29.0`)
- For the admin panel only: a PostgreSQL 19 database (for example a free Neon project in Frankfurt)

## Run it

    pnpm install
    cp .env.example .env        # then set PAYLOAD_SECRET (and DATABASE_URL for /admin)
    pnpm dev                    # http://localhost:3000 redirects to /en

| Command                                           | What it does                                                     |
| ------------------------------------------------- | ---------------------------------------------------------------- |
| `pnpm dev`                                        | Development server                                               |
| `pnpm build` / `pnpm start`                       | Production build and server                                      |
| `pnpm lint`                                       | Biome lint and format check                                      |
| `pnpm typecheck`                                  | TypeScript 7 type check                                          |
| `pnpm test`                                       | Vitest unit tests                                                |
| `pnpm test:e2e`                                   | Playwright tests (desktop and mobile) against a production build |
| `pnpm generate:types` / `pnpm generate:importmap` | Regenerate Payload types and admin import map                    |

## Structure

    brand/                       vector logo (green, white, mark, favicon), rebuilt from the original
    docs/PHASE-3-PLAN.md         stack, pages, data model, API, milestones
    messages/{en,am,om}.json     interface text; am and om fall back to English
    public/brand, public/media   logo files and photos served by the app
    src/app/(site)/[locale]/     public pages (one folder per page)
    src/app/(payload)/           Payload admin (/admin) and API (/api)
    src/collections/             Payload collections (Users with roles, Media)
    src/components/              header, footer, language switch, page shell, admin branding
    src/i18n/                    locale routing, navigation, message loading
    src/lib/pages.ts             the site map used by navigation, tests and the sitemap
    src/proxy.ts                 Next.js 16 proxy: adds the locale prefix
    tests/unit, tests/e2e        Vitest and Playwright
    prototype/                   approved static prototype, kept for reference

## Logo

The files in `brand/` rebuild the original Addis Exporter logo as vectors: the AE monogram is
measured from the old site's logo, the wordmark is set in Montserrat SemiBold. Replace them with
the client's original artwork files when supplied.

## Media credits

Photographs and Instagram images: Addis Exporter. Trace IQ footage: Ecotact / Addis Exporter.
Ecotact's PPWR promo reel is not used (needs Ecotact permission).
