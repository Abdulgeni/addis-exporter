# Addis Exporter platform - Phase 3 end-to-end plan

Status: **draft for approval** (Phase 3 of 4). Prepared 15 December 2026.
Approved inputs: hybrid design (Ledger & Loam brand system, Signal instruments), Stack 2
(Next.js + Payload CMS + Postgres), the 12 client decisions, the v4 prototype in `/prototype`.

New in this revision, at the owner's request:

1. **Original logo.** The old site's AE monogram, wordmark and "Specialty Coffee" line are
   rebuilt as vectors in `/brand` (green, white, mark, favicon). Monogram geometry is measured
   from the original file; the wordmark is set in Montserrat SemiBold, the closest free match.
   _Action:_ ask the client for the original vector artwork (AI, EPS, PDF or SVG) and replace
   these files before launch.
2. **Separate pages.** The single-page prototype becomes a multi-page site with its own URL,
   metadata and share image for every page (section 2).
3. **Latest technologies.** Every package below is the newest release on the npm registry on
   15 December 2026 (section 1). Versions are pinned exactly and updated by Renovate.

---

## 1. Technology stack (all current releases)

| Layer               | Choice                                                      | Version                                                 | Why                                                                                     |
| ------------------- | ----------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Runtime             | Node.js LTS "Lithium"                                       | 26.x (>= 26.13.1, Payload's minimum on the 26 line)     | Current LTS since Oct 2026                                                              |
| Package manager     | pnpm                                                        | 12.29                                                   | Fast, strict, workspace-ready                                                           |
| Framework           | Next.js (App Router, React Server Components)               | 16.5.1                                                  | Inside Payload's supported range (>= 16.4.5 < 17)                                       |
| UI library          | React / React DOM                                           | 19.3.1                                                  | Required by Payload plugins (^19.3.1)                                                   |
| Language            | TypeScript (native compiler)                                | 7.0.2                                                   | **Verified in M1**; fallback to the latest 6.x if Next or Payload type-checking breaks  |
| CMS + auth + admin  | Payload CMS                                                 | 3.96.0                                                  | Admin UI, versions and drafts, localisation, role-based access, all inside the Next app |
| Database            | PostgreSQL on Neon (Frankfurt)                              | 19 (released 19 Nov 2026, supported by Neon on day one) | Branch per pull request for previews                                                    |
| DB adapter          | @payloadcms/db-postgres (Drizzle inside)                    | 3.96.0                                                  | Migrations generated and committed                                                      |
| Media storage       | @payloadcms/storage-vercel-blob                             | 3.96.0                                                  | Originals stored once; sizes made by sharp 0.35                                         |
| Styling             | Tailwind CSS                                                | 4.3.5                                                   | Design tokens from the prototype as CSS variables                                       |
| i18n                | next-intl                                                   | 4.17.3                                                  | `/en`, `/am`, `/om` routes, hreflang, English fallback                                  |
| Motion              | GSAP + ScrollTrigger + SplitText, @gsap/react               | 3.15.1 / 2.1.2                                          | Same motion as the prototype, now with `useGSAP` cleanup                                |
| Smooth scroll       | Lenis (`lenis/react`)                                       | 1.3.30                                                  | Synced to ScrollTrigger; off for reduced motion                                         |
| Animated components | React Bits (copied into `src/components/bits`)              | source                                                  | Now usable because the site is React                                                    |
| Validation          | Zod                                                         | 4.6.7                                                   | One schema shared by forms, server actions and API                                      |
| Maps                | MapLibre GL + PMTiles                                       | 6.22.0 / 4.5.0                                          | No per-view fees; tiles hosted with the site                                            |
| PDF spec sheets     | @react-pdf/renderer                                         | 4.9.2                                                   | Server-rendered lot passports                                                           |
| Email               | Resend + React Email                                        | 6.44.0 / 1.0.12                                         | Transactional mail and double opt-in from addisexporter.com                             |
| Share images        | next/og (Satori)                                            | bundled                                                 | One image per lot, site and story                                                       |
| Bot protection      | Cloudflare Turnstile                                        | managed                                                 | Every public form                                                                       |
| Rate limiting       | @upstash/ratelimit                                          | 2.2.4                                                   | Per IP and per email on every POST                                                      |
| Errors and tracing  | @sentry/nextjs                                              | 11.27.0                                                 | Front end, server and Payload hooks                                                     |
| Lint + format       | Biome                                                       | 2.6.11                                                  | One fast tool for both                                                                  |
| Unit tests          | Vitest                                                      | 5.1.2                                                   | Schemas, utilities, telemetry maths                                                     |
| End-to-end tests    | Playwright                                                  | 1.66.0                                                  | Critical flows, three viewports, reduced motion                                         |
| Hosting             | Vercel, functions pinned to fra1 or dxb1, behind Cloudflare | -                                                       | Pick after RTT tests from Ethio Telecom and Safaricom Ethiopia                          |

Payload's admin interface has no Amharic or Afaan Oromoo translation, so editors work in an
English admin while **content** is stored in all three languages.

## 2. Pages and routes

Every page lives under a locale prefix (`/en`, `/am`, `/om`). English is the default; untranslated
pages fall back to English with a notice (client decision 5).

| Route                            | Page                        | Content and tools                                                                                   |
| -------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------- |
| `/`                              | Home                        | Scroll film (7 real chapters), facts, sites marquee, featured lots, services teaser, journal teaser |
| `/about`                         | About us                    | Since 1972, the six roles, vertical integration, ADDIS Coffee Project summary                       |
| `/services`                      | Services                    | Overview of local and international services                                                        |
| `/services/local`                | Local services              | The Mill, Local QC, Ecotact packaging, booking and quote hub                                        |
| `/services/international`        | International services      | Sourcing, international QC, buyer visits, logistics management                                      |
| `/coffee`                        | Offer list                  | Filters with shareable URLs, compare (up to 3), sample box (up to 5)                                |
| `/coffee/[lot]`                  | Lot passport                | Flavour profile, exporter of record, site pin, PDF spec sheet, add sample                           |
| `/sites`                         | Our sites                   | The six sites plus vertical integration, origin map                                                 |
| `/sites/[site]`                  | Site page                   | Photos, processes, linked lots, map pin at station or zone level                                    |
| `/projects/addis-direct`         | Addis Direct (Tokuma model) | Producer-owned model, fee and impact visualiser (illustrative, legal review)                        |
| `/projects/addis-coffee-project` | ADDIS Coffee Project        | Atoma and Telila commitments                                                                        |
| `/tools/trace-iq`                | Trace IQ demo               | Simulated telemetry instrument, three scenarios                                                     |
| `/tools/jute-bag`                | Jute bag designer           | Logo upload, ICO mark, ink, liner, PNG preview, quote to The Mill                                   |
| `/visits`                        | Origin trips and cupping    | Request form, EAT and local times, ICS hold, staff approval                                         |
| `/journal`, `/journal/[slug]`    | Journal                     | Stories (migrated Tokuma article first)                                                             |
| `/contact`                       | Contact                     | Both phone numbers once confirmed, email, map, form                                                 |
| `/sample-box`                    | Sample box                  | Full-page version of the drawer, request form                                                       |
| `/legal/privacy`, `/legal/terms` | Legal                       | Client to supply text                                                                               |
| `/portal/*`                      | Portal (signed in)          | Buyer: samples, contracts, telemetry. Producer: own lots and bookings                               |
| `/admin`                         | Payload admin               | Staff: everything, with an audit trail                                                              |

Global on every page: header with the original logo, language switch, sample-box button;
footer with contact, newsletter (double opt-in), social links and news.

## 3. Repository structure

```
addis-export/
  brand/                      vector logo files (client originals replace these)
  docs/                       this plan, decisions, runbooks
  prototype/                  approved static prototype (kept for reference)
  messages/{en,am,om}.json    interface strings (client translators own am and om)
  public/                     brand, PMTiles, robots.txt, favicons
  src/
    app/
      (site)/[locale]/...     public pages from section 2
      (site)/[locale]/portal/ signed-in pages
      (payload)/admin/        Payload admin
      api/                    route handlers (section 5)
    collections/              Payload collections (section 4)
    globals/                  Header, Footer, Home, About copy
    components/               ui/, film/, lots/, tools/, bits/ (React Bits)
    lib/                      zod schemas, telemetry, ics, pdf, email, ratelimit
    i18n/                     next-intl routing and request config
    payload.config.ts
  tests/                      unit/ (Vitest), e2e/ (Playwright)
  .github/workflows/ci.yml
```

## 4. Data model (Payload collections)

```mermaid
erDiagram
  USERS ||--o{ SAMPLE_REQUESTS : places
  USERS ||--o{ VISIT_REQUESTS : places
  USERS ||--o{ QUOTE_REQUESTS : places
  PRODUCERS ||--o{ LOTS : "exporter of record"
  SITES ||--o{ LOTS : "processed at"
  LOTS ||--o{ SAMPLE_ITEMS : "requested in"
  SAMPLE_REQUESTS ||--|{ SAMPLE_ITEMS : contains
  SHIPMENTS ||--o{ READINGS : logs
  CONTRACTS ||--o{ SHIPMENTS : covers
  USERS ||--o{ CONTRACTS : "buyer on"
  LOTS ||--o{ AUDIT_LOG : "edits recorded"
```

| Collection           | Key fields                                                                                                                                                                                                       | Access                                                            |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Users                | email, name, company, role (buyer, producer, admin), producer link                                                                                                                                               | Self, admins                                                      |
| Producers            | name, collective, consent file, show name and photos (default off)                                                                                                                                               | Admins; public read only when consent is on                       |
| Sites                | name, kind (station, farm), location text, zone pin, processes, photos                                                                                                                                           | Public read                                                       |
| Lots                 | id, site, producer, exporter of record, process, grade, score, elevation, harvest, notes, moisture, water activity, bags, bag type, status, sample flag, flavour profile, EUDR polygon (hidden), sign-off status | Public read when published; EUDR polygon for approved buyers only |
| SampleRequests       | buyer details, items (max 5), status, courier notes                                                                                                                                                              | Buyer (own), admins                                               |
| VisitRequests        | session, date window, slot, group size, status, ICS token                                                                                                                                                        | Requester (own), admins                                           |
| QuoteRequests        | type (bag, Ecotact, Trace IQ unit, milling, storage, QC, PPWR docs), spec, files, status                                                                                                                         | Requester (own), admins                                           |
| Shipments + Readings | device id, route, contract; readings at 30-minute intervals (temperature, RH, position)                                                                                                                          | Buyer on the contract, admins                                     |
| Contracts            | buyer, lots, terms reference, status                                                                                                                                                                             | Buyer (own), admins                                               |
| Posts                | localised title and body, hero photo, author                                                                                                                                                                     | Public read when published                                        |
| Media                | originals plus generated sizes, alt text per locale, credit, licence                                                                                                                                             | Public read                                                       |
| Subscribers          | email, locale, confirmed at, token                                                                                                                                                                               | Admins                                                            |
| AuditLog             | collection, document, user, diff, time (written by hooks)                                                                                                                                                        | Admins only, append-only                                          |

Localised fields: titles, descriptions, notes, page copy. Non-localised: numbers, codes, files.

## 5. API contracts

All writes validate with the shared Zod schema, check Turnstile, and are rate limited.
Errors return `{ error: { code, message, fields? } }`.

| Method and path                                           | Body / query                                           | Response           | Notes                                                     |
| --------------------------------------------------------- | ------------------------------------------------------ | ------------------ | --------------------------------------------------------- |
| GET `/api/lots`                                           | process, scoreMin, status, sample, site, page          | `{ items, total }` | Same filters as the shareable URL                         |
| GET `/api/lots/[id]/spec.pdf`                             | -                                                      | PDF                | Cached; regenerated when the lot changes                  |
| POST `/api/sample-requests`                               | name, company, email, country, items[1..5]             | `{ id, status }`   | Emails to buyer and coffee@addisexporter.com              |
| POST `/api/visit-requests`                                | session, from, to, slot, groupSize, name, email, notes | `{ id, icsUrl }`   | Status `pending` until staff approve                      |
| GET `/api/visit-requests/[id].ics?t=token`                | -                                                      | text/calendar      | TENTATIVE until approved                                  |
| POST `/api/quotes`                                        | type, spec, email, files (bag PNG, logo)               | `{ id }`           | Files scanned and size-checked; SVG sanitised             |
| POST `/api/newsletter` / GET `/api/newsletter/confirm?t=` | email, locale                                          | 202 / redirect     | Double opt-in                                             |
| POST `/api/trace-iq/webhook`                              | Ecotact payload                                        | 204                | HMAC-signed; shape agreed with Ecotact later (decision 8) |
| GET `/api/shipments/[id]/readings`                        | from, to                                               | `{ readings }`     | Buyer on the contract only                                |

## 6. Milestones (Phase 4, built one module at a time)

Each module: plan, build, verify (results shown), refine. You get one apply command, one verify
command and one commit command per module, all for Git Bash.

| #   | Module                   | Acceptance criteria                                                                                                                                                             |
| --- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | Scaffold                 | Next 16.5 + Payload 3.96 + Tailwind 4.3 + TS 7 build cleanly on Node 26; original logo in header and favicon; `/en` `/am` `/om` routing; Biome, Vitest, Playwright and CI green |
| M2  | Content model            | Collections and globals from section 4; access rules unit-tested; seed with the 4 sample lots, 6 sites, journal post; migrations committed                                      |
| M3  | Marketing pages          | Home film, About, Services (3 pages), Sites (index + 6), Projects (2), Journal, Contact; LCP under 2.5 s on a throttled mid-range Android profile, CLS under 0.1                |
| M4  | Offer list and passports | Filters with shareable URLs, compare, sample box (max 5), PDF spec sheets, emails sent through Resend's test mode                                                               |
| M5  | Visits                   | Request form, EAT and local display, ICS download, admin approval flow, emails                                                                                                  |
| M6  | Tools and quotes         | Jute bag designer, local services booking hub, quote requests with secure uploads                                                                                               |
| M7  | Trace IQ                 | Demo instrument (3 scenarios, 4,320 readings at 60 fps), webhook endpoint ready for Ecotact                                                                                     |
| M8  | Portal                   | Buyer and producer roles, own data only (tested), audit log on lot edits                                                                                                        |
| M9  | Hardening                | WCAG 2.2 AA audit, hreflang + JSON-LD + sitemap + share images, Sentry, security headers, load test                                                                             |
| M10 | Launch                   | Checklist in section 10 complete, DNS cut-over, monitoring on                                                                                                                   |

## 7. Testing strategy

- **Unit (Vitest):** every Zod schema, access-control function, telemetry generator, ICS and PDF builder.
- **End-to-end (Playwright):** browse, filter, compare, add to sample box (cap 5), request samples;
  visit request with ICS; bag quote with a valid and a script-laden SVG; language switch with
  Ethiopic rendering; portal isolation (buyer A cannot see buyer B). Run at 390, 768 and 1440 px,
  and with reduced motion.
- **Performance:** Lighthouse CI budgets on Home, Offer list and a Lot passport (LCP, CLS, INP, JS weight).
- **Accessibility:** axe in Playwright on every page; keyboard-only run of the film, filters, dialogs and tools.

## 8. CI/CD and environments

- GitHub Actions on every pull request: install (pnpm, cached), Biome, type check, Vitest,
  `next build`, Playwright against the preview deployment, Lighthouse CI.
- Environments: **local** (Neon branch or local Postgres 19), **preview** per pull request
  (Vercel preview + Neon branch), **staging** (client review), **production**.
- Secrets live only in Vercel and GitHub encrypted settings; `.env.example` lists names, never values.
- Database migrations run in CI before deploy; destructive migrations need a manual approval.
- Renovate opens weekly update pull requests, so "latest" stays true after launch.

## 9. Content migration from the WordPress site

| Item      | Source                                             | Method                                                            |
| --------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| Page copy | 7 WordPress pages                                  | Rewritten into localised Payload fields; client approves wording  |
| Photos    | 51 prepared files + originals in `prototype/media` | Upload originals to Payload; sizes generated; alt text per locale |
| Journal   | 1 post                                             | Migrated with its images and a redirect from the old URL          |
| Instagram | 12 posts                                           | Selected images kept; live feed only with an official API token   |
| Old URLs  | All WordPress URLs                                 | 301 redirects to the new routes                                   |

## 10. Launch checklist

Client confirmations: lot data and sign-off, producer consent files, translations (am, om),
legal text (privacy, terms, PPWR, export documents, fee model), original logo files, correct
phone number, Ecotact permissions (PPWR reel, Trace IQ data), photo licences.
Technical: DNS and SPF/DKIM/DMARC for Resend, Turnstile keys, Sentry alerts, backups and
point-in-time restore tested, redirects live, sitemap submitted, robots.txt, analytics
(privacy-respecting), 404 and 500 pages, uptime monitor.

## 11. Post-launch monitoring

Sentry error and performance alerts; Vercel Speed Insights for real-user Core Web Vitals
from Ethiopian and European visitors; Neon storage and connection alerts; weekly Renovate
updates; monthly content and translation review with the client.

## 12. Open items and risks

| Risk                              | Mitigation                                                                        |
| --------------------------------- | --------------------------------------------------------------------------------- |
| TypeScript 7 is new               | Verified in M1; one-line fallback to the latest 6.x                               |
| PostgreSQL 19 is weeks old        | Neon supports it; point-in-time restore enabled; upgrade path documented          |
| Original logo files missing       | Vector rebuild in `/brand` until the client supplies originals                    |
| Two phone numbers on the old site | Client to confirm which is current                                                |
| Traceability wording              | "Planned" vs "current" and the blog's "100%" claim need legal review              |
| Photo licences                    | Old site's stock harvest image is not used; all other photos are the client's own |

**Next step:** approve this plan, and Phase 4 starts with M1 (scaffold).
