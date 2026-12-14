# Addis Exporter - website prototype

Prototype of the new addisexporter.com: a B2B platform for international coffee buyers and
Ethiopian producers. Static HTML + vanilla JavaScript, no framework. Phase 2 of the plan
(design prototype); the production build moves to Next.js + Payload CMS in Phase 4.

## Status

Phase 2 prototype approved in `/prototype`. Phase 3 plan: `docs/PHASE-3-PLAN.md`.
Phase 4 (Next.js 16 + Payload 3 app) will live in `src/` at the repository root.

## Run the prototype

Open `prototype/index.html` in a browser. Motion libraries load from `node_modules`
(installed with `npm install`) and fall back to the same pinned versions on jsDelivr.

## Structure

    brand/                       vector logo (green, white, mark, favicon), rebuilt from the original
    docs/PHASE-3-PLAN.md         end-to-end plan: stack, pages, data model, API, milestones
    prototype/index.html         built page (ASCII-only, generated - do not edit by hand)
    prototype/media/             web-ready photos (WebP), Trace IQ video loop, logo files
    prototype/source/page.html   markup and CSS
    prototype/source/app.js      i18n, film controller, lots, compare, sample box, bag designer, visit planner
    prototype/source/trace.js    Trace IQ telemetry demo (simulated data, three scenarios)
    prototype/source/motion.js   GSAP + ScrollTrigger + SplitText + Lenis motion layer
    prototype/tools/build.py     inlines source/ into prototype/index.html (python prototype/tools/build.py)

## Libraries

- gsap 3.15.1 (ScrollTrigger, SplitText) - scroll film, reveals, React Bits-style effects
- lenis 1.3.30 - smooth scrolling, synced to ScrollTrigger
- All motion is skipped when the visitor prefers reduced motion.

## Content rules

- Company facts come only from the client brief and addisexporter.com; anything else is a
  labelled placeholder.
- Tokuma lots show the producer as exporter of record; prices read "Set by producer".
- Lot data, translations, legal wording (EU PPWR, export documents, fee model) and producer
  name consent are pending client confirmation.
- Trace IQ data in the demo is simulated and labelled as such.

## Logo

The files in `brand/` rebuild the original Addis Exporter logo as vectors: the AE monogram is
measured from the old site's logo, the wordmark is set in Montserrat SemiBold. Replace them with
the client's original artwork files when supplied.

## Media credits

Photographs and Instagram images: Addis Exporter. Trace IQ footage: Ecotact / Addis Exporter.
Ecotact's PPWR promo reel is not used (needs Ecotact permission).
