# Addis Exporter - website prototype

Prototype of the new addisexporter.com: a B2B platform for international coffee buyers and
Ethiopian producers. Static HTML + vanilla JavaScript, no framework. Phase 2 of the plan
(design prototype); the production build moves to Next.js + Payload CMS in Phase 4.

## Run it

Open `prototype/index.html` in a browser. Motion libraries load from `node_modules`
(installed with `npm install`) and fall back to the same pinned versions on jsDelivr.

## Structure

    prototype/index.html   built page (ASCII-only, generated - do not edit by hand)
    prototype/media/       web-ready photos (WebP) and the Trace IQ video loop
    src/page.html          markup and CSS
    src/app.js             i18n, film controller, lots, compare, sample box, bag designer, visit planner
    src/trace.js           Trace IQ telemetry demo (simulated data, three scenarios)
    src/motion.js          GSAP + ScrollTrigger + SplitText + Lenis motion layer
    tools/build.py         inlines src/ into prototype/index.html (python tools/build.py)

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

## Media credits

Photographs and Instagram images: Addis Exporter. Trace IQ footage: Ecotact / Addis Exporter.
Ecotact's PPWR promo reel is not used (needs Ecotact permission).
