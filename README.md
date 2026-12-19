<div align="center">

<img src="docs/assets/readme-banner.svg" alt="Addis Exporter - a coffee export platform" width="100%">

<br>

**A two-sided B2B platform for Ethiopian coffee: buyers browse real lots, request samples and track shipments;<br>producers keep their own lots current. Built for addisexporter.com.**

<br>

![Next.js](https://img.shields.io/badge/Next.js-16.5-0d0906?style=for-the-badge&labelColor=16100b&color=e5b66e)
![Payload](https://img.shields.io/badge/Payload-3.96-0d0906?style=for-the-badge&labelColor=16100b&color=e5b66e)
![Postgres](https://img.shields.io/badge/Postgres-19-0d0906?style=for-the-badge&labelColor=16100b&color=e5b66e)
![TypeScript](https://img.shields.io/badge/TypeScript-7-0d0906?style=for-the-badge&labelColor=16100b&color=e5b66e)
<br>
![Tests](https://img.shields.io/badge/tests-377_unit_%2B_686_browser-0d0906?style=for-the-badge&labelColor=16100b&color=1f7f5c)
![Accessibility](https://img.shields.io/badge/WCAG_2.2-AA_tested-0d0906?style=for-the-badge&labelColor=16100b&color=1f7f5c)
![Languages](https://img.shields.io/badge/languages-EN_%C2%B7_%E1%8A%A0%E1%88%9B%E1%88%AD%E1%8A%9B_%C2%B7_Oromoo-0d0906?style=for-the-badge&labelColor=16100b&color=1f7f5c)

</div>

---

## Quick start

```bash
pnpm install
cp .env.example .env     # set PAYLOAD_SECRET, and DATABASE_URL for /admin
pnpm dev                 # http://localhost:3000 redirects to /en
```

With a database, point `DATABASE_URL` at an **empty** Postgres and then:

```bash
pnpm migrate             # create the tables from the committed migrations
pnpm seed                # optional sample content; safe to re-run
pnpm dev                 # open /admin - the first account you create becomes the admin
```

> If an earlier `pnpm dev` already filled a database, Payload's dev mode synced the tables itself.
> Use a fresh empty database for the migrations. Change the model with `pnpm migrate:create <name>`
> and commit the generated files.

---

## How a request travels

<div align="center">
<img src="docs/assets/readme-flow.svg" alt="A request travels from the browser through Next.js and Payload to Postgres, with files in Cloudflare R2 and mail through Resend" width="100%">
</div>

---

## What is in it

| For buyers                                                                        | For producers                                               | For staff                                                       |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------- |
| An offer list with filters that apply as you change them, and a shareable address | Their own lots, where they may change bags and availability | Payload admin at `/admin` for every collection                  |
| A passport page per lot, a flavour radar and a PDF spec sheet                     | Every change written to an append-only audit log            | Sample, visit and quote requests as they arrive                 |
| Side-by-side comparison of up to three lots                                       | Producer names hidden until consent is on file              | Visit approval with a confirmed date and one email out          |
| A sample box of at most five, kept in the browser                                 | Tokuma lots always show the producer as exporter of record  | Accounts made by hand; sign-in locks after five wrong passwords |
| Visit requests shown in the guest's own time zone                                 |                                                             |                                                                 |

**Tools.** A jute bag designer that updates live and sends the design with a quote. Trace IQ, an interactive
demo of a simulated voyage with charts, breach lists and CSV, ready for real device data through a signed
webhook. A flavour wheel that matches a taste to the lots on offer.

**The experience.** A photograph stands behind every page under a light wash, with cards as glass over it.
Five silent films play behind page headers, each trimmed to loop without a jump. Every colour was sampled from
those photographs, and every text pair measured: 1,179 samples across all pages in light and dark, none below AA.
Reduced motion stops all of it.

---

## Commands

| Command                                           | What it does                                                                           |
| ------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `pnpm dev`                                        | Development server                                                                     |
| `pnpm build` · `pnpm start`                       | Production build and server                                                            |
| `pnpm lint` · `pnpm typecheck`                    | Biome lint and format, TypeScript 7                                                    |
| `pnpm test`                                       | Vitest unit tests                                                                      |
| `pnpm test:db`                                    | Real-database tests; needs `TEST_DATABASE_URL`, an empty database it may wipe          |
| `pnpm test:e2e`                                   | Playwright on desktop and mobile, against a production build                           |
| `pnpm load`                                       | Load test of a running build (see `docs/HARDENING.md`)                                 |
| `pnpm migrate` · `pnpm migrate:create <name>`     | Apply or generate database migrations                                                  |
| `pnpm seed`                                       | Add the illustrative content, skipping what exists                                     |
| `pnpm seed:admin`                                 | Claim the first staff account; the password is typed at a prompt, never in the command |
| `pnpm generate:types` · `pnpm generate:importmap` | Regenerate Payload types and the admin import map                                      |

---

## Layout

```text
brand/                        vector logo, rebuilt from the original
docs/PHASE-3-PLAN.md          stack, pages, data model, API, milestones
docs/LAUNCH.md                launch checklist, DNS cut-over, rollback, monitoring
docs/EXPERIENCE.md            palette, surfaces, films, the bar, motion, assistant, taste matcher
docs/HARDENING.md             security, rate limits, password reset, Sentry, SEO, accessibility
docs/PHOTO-CREDITS.md         every photograph and film, and who it belongs to
docs/CLIENT-PREVIEW.md        what to check before sending the link, and the note to send with it
messages/{en,am,om}.json      interface text; am and om fall back to English with a notice
src/app/(site)/[locale]/      public pages, one folder per page
src/app/(payload)/            Payload admin and API
src/collections/ src/globals/ the content model
src/access/ src/hooks/        access rules, audit and ownership hooks
src/migrations/               committed database migrations
src/components/               header, footer, page shell, cards, tools
src/lib/pages.ts              the site map used by navigation, tests and the sitemap
src/proxy.ts                  Next.js 16 proxy: adds the locale prefix
tests/{unit,integration,e2e}  Vitest, Vitest on Postgres, Playwright
prototype/                    the approved static prototype, kept for reference
```

---

## Quality bar

Every module ships only once all of this is green, on a clean clone:

- **377 unit tests** — access rules, filters, PDF, mail, calendar files, picture and SVG safety, the Trace IQ
  simulator and its webhook signature, the password rule, redirects, the assistant and the taste matcher.
- **686 browser tests** on desktop and mobile — including a full WCAG 2.2 AA axe pass on every page in both
  light and dark, keyboard and focus, reduced motion, and a 320 px viewport.
- **Database tests** against a real Postgres: migrations, seed, and access rules checked by signing in as each role.
- **Security**: content security policy, security headers, rate limits shared across servers, and a load test.

---

<details>
<summary><b>Build history</b> — nineteen modules, newest first</summary>

<br>

| Module  | What it added                                                                                                                                                                                                                                                                                                                                                                                         |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **M21** | Ready to show a client. `pnpm seed:admin` claims the first staff account so an open `/admin` cannot be claimed by a stranger; sentences still waiting on an answer are marked "Awaiting from Addis Exporter" instead of showing a raw bracket; the English-fallback notice says a person, not a machine, is doing the translation; and `docs/CLIENT-PREVIEW.md` holds the note to send with the link. |
| **M20** | The README you are reading. An animated banner and an architecture diagram, both drawn for this repository as SVG and both still under reduced motion; badges, a quality bar, and nineteen modules folded away.                                                                                                                                                                                       |
| **M19** | The bar and the filters. One tap opens and closes the small-screen menu; the taste matcher and the portal are reachable from it; the bar fits in all three languages; dark mode warm again; offer-list filters apply themselves. CI gives the browser tests a database of their own.                                                                                                                  |
| **M18** | A CI fix. The workflow drove the browser tests against a database that was never created or migrated.                                                                                                                                                                                                                                                                                                 |
| **M17** | The client's own photographs and films. No flat colour behind a page: each page fixes its own photograph under a light wash, cards are glass over it, five silent films play behind page headers.                                                                                                                                                                                                     |
| **M16** | Surfaces. Warm paper and woven jute from two seamless tiles generated for this site; a process mark on every lot card.                                                                                                                                                                                                                                                                                |
| **M15** | Photographic page headers, and a palette sampled from the photographs themselves.                                                                                                                                                                                                                                                                                                                     |
| **M14** | Page backgrounds in six coffee styles, one composition per page.                                                                                                                                                                                                                                                                                                                                      |
| **M13** | Animated page headers: soft colour fields and the page drawing drifting behind the heading, CSS only.                                                                                                                                                                                                                                                                                                 |
| **M12** | A palette taken from the original logo, and a coffee drawing behind every page, made in code.                                                                                                                                                                                                                                                                                                         |
| **M11** | Experience: dark mode following the device, scroll reveals, page transitions, a guided assistant that answers only from the site's own facts, a flavour wheel and taste matcher, an animated map, a numbers strip.                                                                                                                                                                                    |
| **M10** | Launch: a health check, permanent redirects from the old WordPress addresses, and `docs/LAUNCH.md`.                                                                                                                                                                                                                                                                                                   |
| **M9**  | Hardening: security headers and CSP, shared rate limits, password reset, SEO and share images, optional Sentry that strips personal data, privacy and terms, an automated accessibility test and a load test.                                                                                                                                                                                         |
| **M8**  | The portal. Buyers see their own contracts, shipments and requests; producers see their own lots. Everyone else's data is invisible by rule, not just by page.                                                                                                                                                                                                                                        |
| **M7**  | Trace IQ: an interactive demo of a simulated voyage, a signed webhook for real device data, and a buyer-only readings endpoint.                                                                                                                                                                                                                                                                       |
| **M6**  | Quotes and the jute bag designer, with uploads checked by their real content and re-encoded.                                                                                                                                                                                                                                                                                                          |
| **M5**  | Visits. A request with a window of days, shown in the guest's own time zone; staff approve by hand and one email goes out with a calendar file.                                                                                                                                                                                                                                                       |
| **M4**  | The offer list, a passport page per lot, comparison, the sample box, sample requests, PDF spec sheets and plain-text mail.                                                                                                                                                                                                                                                                            |
| **M3**  | The marketing pages, with real copy from addisexporter.com.                                                                                                                                                                                                                                                                                                                                           |
| **M2**  | The content model: producers, sites, lots, requests, contracts, shipments, readings, posts and an append-only audit log.                                                                                                                                                                                                                                                                              |
| **M1**  | Next.js and Payload, three locales, the original logo, Biome, Vitest, Playwright and CI.                                                                                                                                                                                                                                                                                                              |

Phase 2 prototype: `/prototype`. Phase 3 plan: `docs/PHASE-3-PLAN.md`.

</details>

<details>
<summary><b>Still open</b> — what the client needs to supply</summary>

<br>

- Amharic and Afaan Oromoo translations. Both currently fall back to English with a notice on the page.
  Nothing here is presented as a finished translation.
- Rights for the supplied photographs and films, listed in `docs/PHOTO-CREDITS.md`.
- Legal wording: privacy, terms, and the export-document and EU PPWR claims, all of which need a lawyer.
- Producer consent before any producer name is shown.
- The original logo artwork. `brand/` holds vectors rebuilt from the old site, not the client's own files.
- Visiting hours and address, ink colours and bag sizes, the certificates list, and the export route for the map.

</details>

---

## Requirements

Node.js 26 LTS (26.13.1 or newer) · pnpm 12.29 (`npm install -g pnpm@12.29.0`) · PostgreSQL 19 for `/admin`,
for example a free Neon project in Frankfurt.

## Credits

Photographs and footage from Addis Exporter, from Ecotact, and from Unsplash under its licence — each one
listed with its photographer in `docs/PHOTO-CREDITS.md`. The banner and diagram above were drawn for this
repository. Ecotact's PPWR promo reel is not used; it needs Ecotact's permission first.

<div align="center">
<br>
<sub>Built in phases, each one tested on a clean clone before it shipped.</sub>
</div>
