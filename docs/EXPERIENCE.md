# M11 to M15: experience, palette and page backgrounds

What changed in the look and feel, and what each new part does and does not do. Nothing here needs a database change or a new package.

## Palette: Amber and ink (M15)

Earlier builds tried an espresso palette (M11), a forest one (M12) and a jade one (M13). M15 stopped guessing and took
the palette from the page photographs: sampling all fifteen puts their colour at hue 25, a warm amber.

The palette uses that hue at the extremes. Large areas are nearly black or nearly white; the amber itself only ever
appears in small quantities, as hairlines, links, focus rings and small marks. That is what separates it from the flat
brown of M11, where mid-brown covered everything.

| Token                | Role                                                     | Light value          |
| -------------------- | -------------------------------------------------------- | -------------------- |
| `canopy`, `canopy-2` | Near-black warm: header, page headers, footer            | `#16100b`, `#2d2118` |
| `bean`, `bean-2`     | Almost-white page, and a deeper tone for cards           | `#f9f6f2`, `#efe9e2` |
| `ink`, `muted`       | Text                                                     | `#1c150f`, `#655950` |
| `gold`, `gold-d`     | Amber for hairlines and links, and the tone used on dark | `#7d4a0f`, `#e5b66e` |
| `jade`, `jade-d`     | The second accent, a burnt sienna and a warm sand        | `#7d3e23`, `#eab27b` |
| `cherry`             | Buttons and small alerts only                            | `#a8102a`            |
| `mist`               | Pale text on the near-black                              | `#f7f2eb`            |
| `roast`              | Text and outlines that must follow the theme             | `#16100b`            |

Every pair was checked before it was used: body text sits at 16.8:1, muted text at 6.3:1, amber links at 6.8:1, and
pale text on the near-black at 16.9:1. Dark mode re-points the same tokens; no component mentions a colour directly.

## The photograph is the background (M16 to M18)

There is no flat colour behind a page any more. Each page fixes its own photograph across the whole viewport
(`.page-tex`, with `--page-photo` set by a `.pb-*` class from the page's entry in `src/lib/backdrops.ts`), drifting
and scaling very slowly. Over it sits a single wash (`.page-wash`): a light veil with a small blur, as light as the
text will allow, plus the parchment grain. The palette tokens still set the wash and the type, but what a visitor
sees behind the page is the photograph.

Cards are panes of glass over that photograph rather than blocks of colour: translucent, blurred behind
(`.card-tex`), with the woven jute tile and a photograph at a tenth of full strength under the text.

On the offer list every lot card carries a photograph of its own process across the top of the card - cherries on the
branch for natural, water for washed, a pour for honey, embers for experimental - with the same four images set as
the card's own faint background (`PROCESS_PHOTO`), and a drawn mark in the corner (`ProcessMotif`). The photograph is
decorative and hidden from screen readers, because the card states the process in words as well.

Five silent films play behind page headers: the offer list, About, Sites, the taste matcher, and the home page, which
runs a seed-to-cup montage. Each is trimmed to a few seconds and plays forward then backward, so the loop has no
jump, and each carries `preload="none"` with a poster, so the still underneath is what the browser paints first and
the largest paint is unaffected. Reduced motion removes every film and leaves the still.

A film is dimmed harder than a photograph (`videoBright`, down to `.ph-25`), because what matters for contrast is its
brightest frame rather than its average, and the scrim over a film is deeper than the scrim over a still. Every one
of these settings was chosen by measuring: 1,181 text samples across every page, in light and dark, all above AA.

## Animated page headers (M13)

Each page header carries three large, soft colour fields that drift slowly behind the drawing (`.aurora` in
`globals.css`), a film grain so the colour never bands (`.grain`), and a hairline along the bottom edge that runs from
jade to gold. The page drawing itself drifts over 90 seconds (`.drift`).

Only `transform` and `opacity` are animated, so the browser keeps the whole header on the compositor: there is no
JavaScript, no timer and no repaint of page content. Reduced motion stops every one of them where it stands, which the
global `prefers-reduced-motion` rule already handles, and an end-to-end test checks it.

## Page backgrounds (M14, photographic since M15)

Each page carries a composition of its own, and no two pages share one.

A **photograph fills the page header** on fifteen of the pages: roasted beans, a roaster drum, a burlap sack, cherries
on the branch, an espresso pour, latte art. They come from Unsplash under its licence, which allows commercial use;
`docs/PHOTO-CREDITS.md` lists every photographer and which page uses their picture. Each file is resized and
re-encoded as WebP under 100 KB, lazy-loaded and given a low fetch priority, so none is on the critical path.

Three things sit over the photograph: a jade tint for brand cohesion, a scrim that darkens the side the heading sits
on while leaving the far side of the picture open, and the film grain. The drifting colour fields stay, at a quarter of
their strength. The photograph drifts with them, which gives a slow Ken Burns push.

How far each photograph is dimmed is set per page (`bright` in the spec, `.ph-*` in `globals.css`), chosen from the
photograph's own average brightness, so a dark pour and a pale burlap sack end up at the same weight behind the
heading. That is what keeps text contrast even across pages that look nothing alike.

The **drawings** are made in code (`src/components/Backdrop.tsx`), so there is nothing to download. They now carry the
pages with no photograph (portal, privacy, terms) and sit faintly behind every page body. The map is
`src/lib/backdrops.ts` (`PAGE_BACKDROP`); tests fail if a page has none, if two pages share a drawing, or if a drawing
is listed but unused.

| Page           | Drawing                  | Page              | Drawing                      |
| -------------- | ------------------------ | ----------------- | ---------------------------- |
| About          | Cherry branch, engraved  | Jute bag designer | Woven jute threads           |
| Services       | Rising steam             | Taste matcher     | Cupping wheel rings          |
| Local services | Brewing gear, repeating  | Visits            | Compass rose and a route     |
| International  | Globe and trade routes   | Journal           | Cup-ring stains and splatter |
| Offer list     | Scattered beans          | Contact           | Monoline cups and swirls     |
| Sites          | Altitude contour lines   | Sample box        | Rows of sample pouches       |
| Addis Direct   | Seedlings in rows        | Portal            | Abstract arcs and bands      |
| Coffee Project | Engraved farm sketch     | Privacy, Terms    | Diagonal weave, dot grid     |
| Trace IQ       | Signal arcs and readings |                   |                              |

A parchment speckle (`.paper`) covers the body of the pages that are mostly reading.

## Dark mode

- Follows the device setting. The toggle in the header (wide screens) and in the footer stores a personal choice in this
  browser only (`localStorage`, key `ae-theme`). Nothing is sent to the server.
- A short script in `<head>` sets the theme before the first paint, so there is no light flash.
- Dark mode re-points the same tokens (`html[data-theme="dark"]`). `white` and `black` are the card surface and the line
  tint, so `bg-white` and `border-black/10` follow the theme without touching each component.
- Parts that draw with fixed colours (Trace IQ charts, the jute bag designer, shipment charts) stay on a paper panel
  (`.keep-light`) in dark mode. Do not remove it unless the drawing colours are moved to tokens.

## Motion

All of it is off for visitors who ask for reduced motion, and nothing is hidden until the script runs.

- Scroll reveals: add `data-reveal` to an element. `MotionLayer` adds `.motion-ok` to `<html>` and reveals the element
  when it scrolls into view. Do not put `data-reveal` on anything above the fold (it would delay the first paint).
- Magnetic buttons: add `data-magnetic`. Fine pointers only.
- Page transition: `src/app/(site)/[locale]/template.tsx` (a short rise on each navigation).
- Reading-progress line: CSS scroll-driven animation; browsers without it show nothing.
- Hero photograph: a slow settle (`.kb`). Cards: a lift on hover (`.lift`).

## Guided assistant

`src/lib/assistant.ts` (engine) and `src/components/ChatAssistant.tsx` (window).

- No AI service, no key, no cost, and no network call. A question is matched to a topic by keywords, and the answer is a
  message in `messages/en.json` under `assistant.a`. Nothing typed is sent or stored.
- It cannot quote a price. Prices are set by each producer and shared on request; the answer says so and offers the team.
- Anything it does not recognise goes to the team (email, phone, contact page).
- To add or change a topic: add an intent in `assistant.ts`, an answer under `assistant.a.<id>`, and any link labels under
  `assistant.links`. `tests/unit/assistant.test.ts` checks that every intent has an answer, every link goes to a real page,
  and no answer contains a currency amount.
- Amharic and Afaan Oromoo: answers and buttons fall back to English until translators supply `assistant.*`. Typed
  questions are matched in English words; the buttons work in every language.
- It is a non-modal dialog: Escape closes it and returns focus to the button, and the page behind stays usable.

## Taste matcher (`/tools/taste`)

- A flavour wheel plus checkboxes for the six flavour axes lots already carry (acidity, sweetness, body, florals, fruit,
  finish). The wheel is a pointer shortcut; the checkboxes are the keyboard and screen-reader controls.
- Fit is the average of each lot's own scores on the picked axes, shown as a percentage. Sold lots and lots without flavour
  scores are left out (`src/lib/taste.ts`, tested).
- Only lot id, name, process, score, notes, status, the Illustrative flag and the flavour scores reach the browser. Producer
  names, prices and exporter fields do not (checked in `experience.spec.ts`).

## Origin map

- A drawn outline of Ethiopia with zone-level pins (Gera zone, southern Ethiopia) and Addis Ababa. It is an illustration, not
  a survey map, and the page says so. Pins are never farm positions (client decision 2).
- The route is drawn with a moving dot along the real path length. With reduced motion the whole route is drawn at once.
- The text list under the map is the accessible version of the same facts.
- The route to the port is open: the label reads `[PLACEHOLDER — client to confirm the export route]`.

## Numbers strip

1972 is the year Addis Exporter was established (stated on the About page). "Years in the coffee trade" is the current year
minus 1972, and the site count and language count come from the code, not from claims. Counters end on the real number; the
final value is always in the page text for screen readers.

## Open client items

- The export route and port for the map.
- Certificates and memberships to show in the numbers strip (the box shows a placeholder until supplied).
- Courier terms for the sample box (the assistant repeats the placeholder).
- Amharic and Afaan Oromoo text for `assistant`, `taste`, `originMap`, `stats` and `theme`.
- Confirm the Gera zone and southern Ethiopia positions on the map.
