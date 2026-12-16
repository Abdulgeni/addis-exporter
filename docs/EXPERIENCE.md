# M11 and M12: experience, palette and backdrops

What changed in the look and feel, and what each new part does and does not do. Nothing here needs a database change or a new package.

## Palette: Forest and Gold (M12)

The first M11 build used an espresso palette. It was replaced in M12 by Forest and Gold, taken from the original logo and
site. The colours are design tokens in `src/app/(site)/globals.css` (`@theme`). The token names were kept across all three
palettes so every component keeps working; only the values changed.

| Token                | Role                                                       | Light value          |
| -------------------- | ---------------------------------------------------------- | -------------------- |
| `canopy`, `canopy-2` | Deep forest: header, hero, dark sections, footer           | `#0c2621`, `#123a32` |
| `bean`, `bean-2`     | Warm ivory page colour and a deeper ivory for cards, chips | `#f6f3e9`, `#ebe8d8` |
| `ink`, `muted`       | Text                                                       | `#0e1c18`, `#44544d` |
| `cherry`             | Coffee-cherry red: buttons and small alerts only           | `#a8102a`            |
| `gold`, `gold-d`     | Antique gold (on ivory) and light gold (on forest)         | `#7d5f18`, `#d9b66e` |
| `mist`               | Pale text on forest                                        | `#eef2e8`            |
| `roast`              | Text and outlines that must follow the theme               | `#0c2621`            |

## Page backdrops (M12)

Every page except the home page has its own coffee drawing, so no two pages look alike. The drawings are made in code
(`src/components/Backdrop.tsx`), so there are no image files to download. The page-to-drawing map is
`src/lib/backdrops.ts` (`PAGE_BACKDROP`); a test fails if a page has none or two pages share one.

| Page                | Drawing                     | Page              | Drawing                        |
| ------------------- | --------------------------- | ----------------- | ------------------------------ |
| About               | Coffee branch with cherries | Trace IQ          | Signal arcs and a reading line |
| Services            | Rising steam                | Jute bag designer | Woven jute                     |
| Local services      | Grinder burrs               | Taste matcher     | Cupping rings                  |
| International       | Globe and trade routes      | Visits            | Compass and a route            |
| Offer list (coffee) | Scattered beans             | Journal           | Coffee-ring stains             |
| Sites               | Altitude contour lines      | Contact           | Ripples from a corner          |
| Addis Direct        | Seedlings in rows           | Sample box        | Rows of coffee pouches         |
| Coffee Project      | Terraced hillside           | Portal            | Honeycomb                      |
| Privacy             | Fine diagonal weave         | Terms             | Dot grid                       |

Where the site has a fitting photograph, it is laid under the drawing at low strength (`PAGE_PHOTO`, each file under
120 KB, lazy-loaded, low priority). The drawings are still, hidden from screen readers, and drawn fainter when they
repeat densely, so the heading and lead text keep their contrast. The home page keeps its photo hero.

Every text and background pair was checked by axe on every page, in light and in dark (`tests/e2e/a11y.spec.ts`,
`tests/e2e/experience.spec.ts`). Text over photographs was measured by sampling pixels.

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
