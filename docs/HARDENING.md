# Hardening (M9)

What was added to make the site safe and findable before launch, how to switch each part on, and what is still open.

## What to set on Vercel

| Setting                                   | Value                         | Notes                                                                                                                                                                |
| ----------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                    | `https://` your final address | Drives canonical links, the sitemap, share images, HSTS and the secure-cookie flag.                                                                                  |
| `TRUST_CF_CONNECTING_IP`                  | `1`                           | Only once traffic really goes through Cloudflare **and** the `*.vercel.app` address is closed or locked. See "Rate limits".                                          |
| `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN` | your Sentry DSN               | Both are optional. Set the public one **before the build**: the browser bundle and the security policy read it at build time. Leave both empty to have no reporting. |
| `SENTRY_ENVIRONMENT`                      | `production`                  | Optional label.                                                                                                                                                      |
| `RATE_LIMIT_BYPASS_TOKEN`                 | a long random value           | Leave it **unset** in production. Only for a short load test on a staging copy.                                                                                      |
| `S3_*` (five settings)                    | from Cloudflare R2            | See `.env.example`. Without them, uploaded pictures are lost on Vercel.                                                                                              |

Enter secrets in the Vercel dashboard, never in chat, commands or the repository.

Run `pnpm migrate` once after updating: M9 adds one table (`rate_limits`).

## Security headers

Set in `next.config.ts`, built by `src/lib/security-headers.ts` and covered by tests.

- **Content Security Policy.** Scripts, styles, images, media, fonts and connections are allowed from the site itself only
  (plus the Sentry address when one is configured). Frames, plugins and `<base>` tricks are off, forms may only post to
  the site, and plain-http sub-requests are upgraded on an https site.
- **Known trade-off:** scripts and styles still allow `'unsafe-inline'`, because Next.js and the CMS write small inline
  scripts and styles of their own. Removing it needs per-request nonces, which would also turn off static pages. The
  other limits (no other origins, no `eval`, no framing) still apply. Revisit if a future Next.js release supports nonces
  on static pages.
- **`/admin`** additionally allows `https://cdn.jsdelivr.net` for scripts, styles and fonts, because the CMS's code editor
  loads from there. Nothing else gets this.
- Also set: HSTS (https only), `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`
  and a `Permissions-Policy` that switches off camera, microphone, location, payment, USB and ad cohorts.
- The CMS no longer asks Gravatar for staff pictures (that leaked a hash of each staff email).
- The form libraries run in a mode that needs no `eval` in the browser (`src/lib/zod.ts`).

## Rate limits

- Forms that send mail or write data (samples, visits, quotes, the calendar file, the Trace IQ webhook, password reset)
  are limited per visitor and, for the ones that email someone, per email address (3 per hour), so the site cannot be
  used to flood a stranger's inbox.
- The counter lives in Postgres (`rate_limits` table), so the limit holds across all serverless instances. A
  per-instance counter runs first. If the database is unreachable, the per-instance counter alone applies (it fails open
  rather than blocking real customers). Old rows are swept automatically.
- **Behind Cloudflare** the site sees Cloudflare's addresses, so every visitor would share one limit. Set
  `TRUST_CF_CONNECTING_IP=1` to use the real visitor address from the `CF-Connecting-IP` header. That header can be forged
  by anyone who reaches the origin directly, so first make the origin accept Cloudflare only (disable or password-protect
  the `*.vercel.app` address, or use Cloudflare's Authenticated Origin Pulls). Until then, leave the setting off.
- **Not limited:** the sign-in endpoint (`/api/users/login`) has no per-address limit; accounts lock for ten minutes after
  five wrong passwords. Add a Cloudflare rate-limiting rule for `/api/users/login` at launch.
- **Bot protection (Cloudflare Turnstile)** is not added: it needs the client's Cloudflare keys. It is the natural next
  step for the three public forms.

## Password reset

Accounts are made by staff (no public sign-up), but anyone with an account can now reset a forgotten password.

- `/en/portal/forgot` sends a one-time link, valid for one hour. The page always answers the same way, whether or not the
  address has an account, and the work happens after the response, so timing does not give it away either.
- The token sits in the part of the address after `#`, so it never reaches server logs or `Referer` headers. The reset page
  reads it and removes it from the address bar.
- A new request replaces the old link. Resetting signs out every session and clears a lockout. There is no automatic
  sign-in afterwards.
- **One password rule everywhere** (admin, portal, API): 12 to 128 characters, at least 5 different characters, not a common
  word with digits or symbols added, and not containing the part of the email before the `@`. Passwords staff set for others
  in `/admin` must meet it too.
- To be confirmed with the client: that self-service reset is acceptable for buyer and producer accounts.

## Error reporting (Sentry)

Off unless a DSN is set. When on, the server and the browser report errors, after `src/lib/sentry-scrub.ts` removes the
signed-in user, cookies, request bodies, environment values, secret headers, email addresses, token-like strings, and
query strings and fragments from addresses. Tests send a real report to a local stand-in and check that none of that
arrives. With no DSN, no Sentry code is in the browser download at all.

- **Open follow-up:** readable stack traces need source maps uploaded at build time, which needs a Sentry auth token
  (`withSentryConfig`). Not set up.
- Visitors who hit an unexpected error see a friendly page with a reference code and the contact email.

## Search and sharing

- `/sitemap.xml` lists every public page in all three languages, with `hreflang` alternates, lots, journal posts and sites
  taken from the database. `/robots.txt` keeps `/admin`, `/api/` and the portal out of search.
- Every page has a canonical link, `hreflang` for `en`, `am`, `om` and `x-default` (English), and Open Graph and Twitter
  card tags. Share images (1200 by 630, with the real logo) are made on demand at `/og/...` and cached for an hour.
  Their text is English only.
- Structured data (JSON-LD) uses only published facts: Organization and WebSite on the home page, breadcrumbs on pages, an
  Article on journal posts. No social profile links until the client supplies them.

## Accessibility

- `tests/e2e/a11y.spec.ts` runs axe-core with WCAG 2.0, 2.1 and 2.2 level A and AA rules (including target size) on every
  public page in all three languages, desktop and phone, plus the 404 page, the open mobile menu and a form showing
  errors. It also checks the skip link, that a focused control is never hidden under the sticky header (2.4.11), a visible
  focus ring, reduced motion (nothing keeps animating), and no sideways scrolling at 320 px wide.
- Axe cannot judge text laid over photos. That was measured separately by sampling the pixels behind each piece of text.
  Result: the home hero, film strip and site cards needed darker overlays, which were added. Re-check after any change to
  a photo or an overlay.
- Fixed along the way: the page header overflowed on a 320 px screen; the "placeholder translation" notice sat outside any
  landmark (it is now inside `<main>`); unknown addresses now show the site's own 404 page (`src/app/global-not-found.tsx`,
  English, with links into each language) instead of a bare one.
- **Still to do by a person before launch:** a screen-reader pass (NVDA with Firefox or Chrome on Windows, VoiceOver on a
  phone) on the sample box, the quote form, Trace IQ and the portal, and a keyboard-only run through each form. Automated
  tools find roughly a third of real problems.
- Amharic pages download about 380 KB of Ethiopic fonts (English and Oromo pages: 83 KB). Fonts load only when Ethiopic
  characters are on the page and show fallback text meanwhile.

## Load test

`pnpm build && pnpm start`, then in another terminal:

    node tests/load/run.mjs http://localhost:3100 10 20

(10 seconds per page, 20 concurrent visitors.) To include the form without being limited, start the site with
`RATE_LIMIT_BYPASS_TOKEN=<value>` and run the test with `LOAD_BYPASS_TOKEN=<same value>`. Only run it against a copy you
own, never against the live site without warning the host.

Indicative results on a 2-core sandbox shared with the database, production build, nearly empty database (read these as
relative, not as Vercel numbers):

| Page                       | Requests per second | p50    | p97.5    |
| -------------------------- | ------------------- | ------ | -------- |
| Home (English)             | 537                 | 34 ms  | 65 ms    |
| About (Amharic)            | 585                 | 30 ms  | 58 ms    |
| Sitemap                    | 1,374               | 13 ms  | 25 ms    |
| Share image                | 1,081               | 16 ms  | 42 ms    |
| Visit form, rejected input | 1,108               | 15 ms  | 32 ms    |
| **Coffee list**            | **79**              | 212 ms | 1,028 ms |

The coffee list is the slow one: it reads the lots from the CMS on every request (needed so filters and new lots show at
once). Real traffic for this business is far below these numbers, and each Vercel instance has its own capacity, but if the
list becomes busy the first remedy is to cache it for a short time and clear the cache when a lot is saved.

## Open items

- Client to confirm: privacy and terms wording (the pages are drafts with placeholders, marked for legal review), retention
  periods, the provider list, DHL terms, governing law.
- Turnstile keys; Sentry account; Cloudflare rules for login rate limit and origin lock-down.
- Check the code-editor field for the EUDR polygon on a lot in `/admin` after deploying (it loads from jsDelivr, which the
  build machine could not reach).
- Screen-reader pass (above).
