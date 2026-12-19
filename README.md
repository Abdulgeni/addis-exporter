# Addis Exporter - website prototype

Prototype of the new addisexporter.com: a B2B platform for international coffee buyers and
Ethiopian producers. Static HTML + vanilla JavaScript, no framework. Phase 2 of the plan
(design prototype); the production build moves to Next.js + Payload CMS in Phase 4.

## Status

- Phase 2 prototype (approved): `/prototype`
- Phase 3 plan (approved): `docs/PHASE-3-PLAN.md`
- Phase 4, module M1: Next.js 16.5 + Payload 3.96 multi-page app with English, Amharic and
  Afaan Oromoo routes, the original logo, Biome, Vitest, Playwright and CI.
- Phase 4, module M2: the content model. Producers, Sites, Lots, SampleRequests,
  VisitRequests, QuoteRequests (and private QuoteFiles), Contracts, Shipments, Readings, Posts,
  Subscribers and an append-only AuditLog, plus the Site settings global. Access rules are unit-tested
  and tested against a real Postgres. Committed migrations and an idempotent seed (4 illustrative lots,
  6 sites with photos, 1 placeholder journal post).
- Phase 4, module M3: the marketing pages. Home with the scroll film (real photos, GSAP and
  Lenis, plain stacked list for phones and reduced motion), About, Services (local and international),
  ADDIS Coffee Project, Addis Direct, Contact with the phone number, and a Journal that reads published
  posts from the CMS. Real English copy from addisexporter.com; Amharic and Afaan Oromoo still need a human
  translator and fall back to English with a notice.
- Phase 4, module M4: the offer list at `/coffee` (filters kept in the address so a filtered list
  can be shared), a passport page per lot with a flavour radar, side-by-side compare (up to three lots, shareable
  address), the sample box (at most five samples, kept in the browser), a request form that stores the request
  with the buyer's consent, a PDF spec sheet per lot (`/api/spec/<lot id>`, English only), and plain-text emails
  through Resend. Tokuma lots always show the producer as exporter of record, priced by the producer.
  Producer names stay hidden until consent is on file. New database migration: run `pnpm migrate`.
- Phase 4, module M5: visits. The `/visits` page takes a request (session, a window of days, a
  preferred start hour in Addis Ababa time, group size) and shows the same moment in the guest's own time zone.
  Nothing is booked automatically: staff open Visit requests in `/admin`, set the confirmed date, and change the
  status to Approved or Declined (approval needs a confirmed date). The guest is then emailed once, with a
  calendar (.ics) file attached; a tentative hold is also available right after the request, through a private
  link. Resend settings are the same as for samples. New database migration: run `pnpm migrate`.
  Placeholders for the client: visiting hours, the visit address, the usual visit length (calendar holds last
  2 hours) and the privacy wording.
- Phase 4, module M6: quotes and the jute bag designer. `/services/local` has a quote and booking form
  (milling, storage, quality control, Ecotact packaging). `/tools/jute-bag` lets a buyer place a logo, set the
  text lines, ICO marks, ink colours and liner, see the bag update live, download the preview as a PNG, and send
  the design with a quote request. Uploads are PNG, JPEG or SVG only, 3 MB each, 4 MB in total, at most 3 files.
  Every picture is checked by its real content (not its name), SVGs are validated against an allow-list and then
  stored as a PNG, and all pictures are re-encoded so hidden data is removed. Pictures are private (admin only).
  Storage: on your computer they go to `.uploads/` (not committed). On Vercel the disk is not kept, so set the five
  `S3_*` settings (see `.env.example`, Cloudflare R2 with a private bucket) before going live, or uploads are lost.
  New database migration: run `pnpm migrate`. New packages: `@payloadcms/storage-s3`, `fast-xml-parser`.
  Placeholders for the client: ink colours, bag sizes, liner options and the privacy wording.
- Phase 4, module M7: Trace IQ. `/tools/trace-iq` is an interactive demo of a simulated voyage from
  Addis Ababa (4 destination ports, 30, 60 or 90 days, up to 4,320 readings, three scenarios), with a route map,
  temperature and humidity charts, adjustable limits, a breach list, a daily table as the text alternative, and a CSV
  copy or download. It is clearly labelled as simulated. Real device data has a signed webhook,
  `POST /api/trace-iq/webhook` (set `TRACE_IQ_WEBHOOK_SECRET`; the format is provisional until Ecotact confirms it,
  see `docs/TRACE-IQ-WEBHOOK.md`), and a buyer-only reading endpoint, `GET /api/shipments/<id>/readings`.
  New database migration (a unique index): run `pnpm migrate`.
- Phase 4, module M8: the portal. `/portal` is a sign-in for buyers and producers. A buyer sees their own
  contracts, shipments (with the Trace IQ readings as charts, a summary and a CSV) and the requests they sent while
  signed in. A producer sees their own lots and may change bags and availability only; every change is audit-logged.
  Everyone else's data is invisible by rule, not just by page (tested by signing in as each role). Accounts are made
  by staff in `/admin`. Sign-in locks after five wrong passwords. No database migration. To see it working:
  `PORTAL_DEMO=add pnpm seed:portal-demo` on a development database (see `docs/PORTAL.md`).
- Phase 4, module M9: hardening. Security headers and a content security policy; form limits shared
  across servers (Postgres) with a per-email cap; self-service password reset and one password rule; sitemap, robots,
  canonical and `hreflang` links, social cards, JSON-LD and generated share images; optional Sentry error reporting that
  strips personal data; draft privacy and terms pages; an automated WCAG 2.2 AA test (axe, keyboard, focus, reduced
  motion, 320 px) and a load test. New database migration: run `pnpm migrate`. New settings are listed in
  `.env.example`; what to set and what is still open is in `docs/HARDENING.md`.
- Phase 4, module M10: launch. A health check for uptime monitors (`/api/health`), permanent redirects from
  old WordPress addresses (`src/lib/redirects.ts`), and `docs/LAUNCH.md`: client confirmations, accounts and settings,
  email DNS, Cloudflare, a staging rehearsal with a restore test, cut-over and rollback steps, and monitoring.
- Phase 4, module M11: experience. A colour palette (replaced in M12) with a dark mode that follows the device,
  scroll reveals, magnetic buttons, page transitions and a reading-progress line (all off for reduced motion); a guided
  assistant on every page that answers only from the site's own facts and sends nothing anywhere; a flavour wheel and
  taste matcher at `/tools/taste`; an animated map of the sites; and a numbers strip that uses confirmed facts only.
  No database migration and no new packages. Details and open client items are in `docs/EXPERIENCE.md`.
- Phase 4, module M12: palette and backdrops. A Forest and Gold palette taken from the original logo (light and
  dark), and a different coffee drawing behind every page, made in code. No migration and no new packages.
- Phase 4, module M13: a modern jade palette, and animated page headers where soft colour fields and the
  page drawing drift slowly behind the heading. CSS only, and still under reduced motion. No migration, no new packages.
- Phase 4, module M14: page backgrounds. Six coffee styles - moody photography, seamless repeats, monoline
  doodles, watercolour stains, abstract shapes and botanical engraving - one composition per page. No new packages.
- Phase 4, module M15: photographic page headers and a palette taken from them. Fifteen coffee
  photographs from Unsplash fill the page headers, each dimmed to suit its own brightness, and the palette is sampled
  from the photographs themselves. Credits in `docs/PHOTO-CREDITS.md`. No new packages.
- Phase 4, module M16: surfaces. The page is warm paper and cards are woven jute, from two seamless tiles
  generated for this site; each lot card carries a mark for its process; and the home hero plays a looping film built
  from the page photographs. No new packages.
- Phase 4, module M17 (this build): the client's own coffee photographs and films. There is no flat colour behind a
  page any more: each page fixes its own photograph across the viewport under a light wash, cards are glass over it,
  five silent films play behind page headers, and each lot card carries a photograph of its process. No new packages.
- Phase 4, module M18: a CI fix. The workflow drove the browser tests against a database that was never
  created or migrated, so every page that reads the database answered 500 there. No change to the site itself.
- Phase 4, module M19 (this build): the bar and the filters. One tap opens and closes the small-screen menu, the
  taste matcher and the portal are reachable from it, the bar fits in all three languages, dark mode is warm again,
  and the offer-list filters apply themselves. CI gives the browser tests a database of their own.

## Requirements

- Node.js 26 LTS (26.13.1 or newer) from nodejs.org
- pnpm 12.29 (`npm install -g pnpm@12.29.0`)
- For the admin panel only: a PostgreSQL 19 database (for example a free Neon project in Frankfurt)

## Run it

    pnpm install
    cp .env.example .env        # then set PAYLOAD_SECRET (and DATABASE_URL for /admin)
    pnpm dev                    # http://localhost:3000 redirects to /en

With a database (for `/admin` and the content model), set `DATABASE_URL` in `.env` to an **empty** database, then:

    pnpm migrate                # create the tables from the committed migrations
    pnpm seed                   # optional: 4 illustrative lots, 6 sites, 1 journal post (safe to re-run)
    pnpm dev                    # open /admin; the first account you create becomes the admin

If a database was already filled by an earlier `pnpm dev` (Payload dev mode synced tables itself), use a new empty
database for the migrations. Change the model with `pnpm migrate:create <name>` and commit the generated files.

| Command                                           | What it does                                                             |
| ------------------------------------------------- | ------------------------------------------------------------------------ |
| `pnpm dev`                                        | Development server                                                       |
| `pnpm build` / `pnpm start`                       | Production build and server                                              |
| `pnpm lint`                                       | Biome lint and format check                                              |
| `pnpm typecheck`                                  | TypeScript 7 type check                                                  |
| `pnpm test`                                       | Vitest unit tests                                                        |
| `pnpm test:db`                                    | Real-database tests; needs `TEST_DATABASE_URL` (an empty DB it may wipe) |
| `pnpm test:e2e`                                   | Playwright tests (desktop and mobile) against a production build         |
| `pnpm load`                                       | Load test of a running production build (see `docs/HARDENING.md`)        |
| `pnpm migrate` / `pnpm migrate:create <name>`     | Apply or generate database migrations                                    |
| `pnpm seed`                                       | Add the illustrative sample content (skips what exists)                  |
| `pnpm generate:types` / `pnpm generate:importmap` | Regenerate Payload types and admin import map                            |

## Structure

    brand/                       vector logo (green, white, mark, favicon), rebuilt from the original
    docs/PHASE-3-PLAN.md         stack, pages, data model, API, milestones
    docs/LAUNCH.md               launch checklist, DNS cut-over, rollback, monitoring
    docs/EXPERIENCE.md           palette, dark mode, motion, guided assistant, taste matcher, map, numbers strip
    docs/HARDENING.md            security, rate limits, password reset, Sentry, SEO, accessibility, load test
    messages/{en,am,om}.json     interface text; am and om fall back to English
    public/brand, public/media   logo files and photos served by the app
    src/app/(site)/[locale]/     public pages (one folder per page)
    src/app/(payload)/           Payload admin (/admin) and API (/api)
    src/collections/, src/globals/ Payload content model (see the plan, section 4)
    src/access/, src/hooks/       access rules, audit and ownership hooks
    src/migrations/              committed database migrations
    src/seed/                    idempotent sample content
    src/components/              header, footer, language switch, page shell, admin branding
    src/i18n/                    locale routing, navigation, message loading
    src/lib/pages.ts             the site map used by navigation, tests and the sitemap
    src/proxy.ts                 Next.js 16 proxy: adds the locale prefix
    tests/unit, tests/integration, tests/e2e   Vitest, Vitest on Postgres, Playwright
    prototype/                   approved static prototype, kept for reference

## Logo

The files in `brand/` rebuild the original Addis Exporter logo as vectors: the AE monogram is
measured from the old site's logo, the wordmark is set in Montserrat SemiBold. Replace them with
the client's original artwork files when supplied.

## Media credits

Photographs and Instagram images: Addis Exporter. Trace IQ footage: Ecotact / Addis Exporter.
Ecotact's PPWR promo reel is not used (needs Ecotact permission).
