# Launch guide (M10)

How to take the site from the preview address to the real domain, in an order that can be undone at every step. Items
marked **Client** need an answer from Addis Exporter; the rest are technical. Tick each box in your own copy.

## 1. Before anything else: client confirmations

- [ ] **Client** Lot data and sign-off (lots are illustrative until then; keep the "illustrative" labels on)
- [ ] **Client** Producer consent files for every producer name shown on the map
- [ ] **Client** Amharic and Afaan Oromoo translations (machine text is never final; untranslated text falls back to English)
- [ ] **Client** Legal text: privacy, terms, EU PPWR and export-document claims, fee model, liability, governing law
      (the pages are drafts with `[PLACEHOLDER]` marks; a lawyer must approve them)
- [ ] **Client** Original logo files, the correct phone number (`+251 90 334 0405` is in use), visiting hours and address
- [ ] **Client** Ecotact permissions (PPWR reel, Trace IQ data), photo licences, social profile links
- [ ] **Client** The old WordPress address list (section 4) and the journal article to move across
- [ ] **Client** Self-service password reset for buyer and producer accounts is acceptable

## 2. Accounts and settings (do these in the dashboards yourself; never send secrets in chat)

- [ ] **Vercel Pro** for production (the free plan is not for commercial use). Region `fra1`, with `dxb1` as the second.
- [ ] **Neon**: production database in Frankfurt, a separate branch for staging. Turn on point-in-time restore and note
      the window your plan allows. Add storage and connection alerts.
- [ ] **Cloudflare**: the domain, proxied. R2 bucket `addis-quotes` is private (no public access).
- [ ] **Vercel settings**, production environment:

| Setting                                                                             | Value                                                                             |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                                              | `https://` the final address, no trailing slash                                   |
| `DATABASE_URL`, `PAYLOAD_SECRET`                                                    | production database; a new long random secret (not the one used while developing) |
| `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | from Cloudflare R2                                                                |
| `RESEND_API_KEY`, mail sender settings                                              | from Resend (see `.env.example`)                                                  |
| `TRACE_IQ_WEBHOOK_SECRET`                                                           | long random value; share it with Ecotact only through a password manager          |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`                                              | optional; set the public one before the build                                     |
| `TRUST_CF_CONNECTING_IP`                                                            | `1` only after section 5 is done                                                  |
| `RATE_LIMIT_BYPASS_TOKEN`                                                           | leave unset                                                                       |

Run `pnpm migrate` against the production database once, before the first production deploy, from your own computer with
`DATABASE_URL` pointing at it. Never run `pnpm seed` there: it adds illustrative lots.

## 3. Email (Resend)

- [ ] Add the sending domain in Resend and copy the DNS records it shows into Cloudflare DNS: the SPF and DKIM records it
      lists, set to **DNS only** (grey cloud), not proxied.
- [ ] Add a DMARC record, starting gently: name `_dmarc`, type TXT, value `v=DMARC1; p=none; rua=mailto:` plus a mailbox
      that someone reads. After two weeks of clean reports, change `p=none` to `p=quarantine`.
- [ ] Send a test through the sample-request form to an outside mailbox (Gmail and one more). Check it arrives in the inbox
      and that the headers show SPF, DKIM and DMARC as pass.
- [ ] Confirm `coffee@addisexporter.com` is read daily: every form sends there.

## 4. Old addresses (redirects)

`src/lib/redirects.ts` lists old WordPress addresses and where each now goes (permanent redirects, tested). Two are in:
`/about-us` and the Tokuma story. **Ask the client for every other address that has visitors or links** (the old site's
sitemap, plus the pages shown in Google Search Console), add one line each, and run the tests. Until the journal article is
moved into `/admin`, the Tokuma story points to the Addis Direct page.

## 5. Putting Cloudflare in front

- [ ] In Vercel, add the domain. In Cloudflare DNS, point it at Vercel (proxied) and set SSL mode **Full (strict)**.
- [ ] Make the origin accept Cloudflare only: use Vercel's firewall or Cloudflare's Authenticated Origin Pulls, and close
      or password-protect the `*.vercel.app` address.
- [ ] Only then set `TRUST_CF_CONNECTING_IP=1` and redeploy (otherwise anyone can fake the visitor address).
- [ ] Add a Cloudflare rate-limiting rule for `/api/users/login` (for example 10 per minute per address): the login has no
      per-address limit of its own.
- [ ] Add Cloudflare Turnstile to the three public forms when the client's keys are ready (not built yet).

## 6. Staging rehearsal (a day or more before)

- [ ] Deploy to a staging address with a copy of production settings and a **separate** database branch.
- [ ] Create the first admin account (the first account created becomes the admin), then real staff accounts.
- [ ] Walk through: a sample request, a visit request and its approval, a quote with pictures, a password reset email,
      the portal as a buyer and as a producer, the admin EUDR polygon field (it loads its editor from jsDelivr).
- [ ] Run `node tests/load/run.mjs <staging address>` only against staging, with the host's knowledge.
- [ ] **Restore test:** use Neon's point-in-time restore to a new branch, open the site against that branch, confirm the data
      is there. A backup that was never restored is not a backup.
- [ ] Screen-reader pass (NVDA, VoiceOver) on the sample box, quote form, Trace IQ and the portal.
- [ ] Check `/sitemap.xml` and `/robots.txt` on staging; make sure staging itself is **not** indexed (password-protect it).

## 7. Cut-over day

1. Lower the DNS TTL of the current records to 5 minutes the day before.
2. Take a note of the old site's current DNS records (keep a screenshot) so you can go back.
3. Run the production migration (section 2) and deploy production; open it on its `*.vercel.app` address and click through.
4. Create the admin account and the real content in `/admin` (producers, sites, lots, the journal article).
5. Switch the DNS records to Vercel. Within minutes check: home page in all three languages, `/api/health` returns
   `{"ok":true}`, the sample form delivers an email, an old address redirects (`/about-us`).
6. Submit `https://<domain>/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
7. Watch Sentry and the uptime monitor for the first hours.

**Going back:** put the old DNS records back (the 5-minute TTL makes this quick). The database is not touched by a DNS
switch. If a code change is the problem, use Vercel's "Instant rollback" to the previous deployment. A migration that
only adds tables (all of them so far) is safe to leave in place after a rollback.

## 8. Monitoring (switch on at launch)

- [ ] **Uptime monitor** (any service; the free tier of one is enough) checking `https://<domain>/api/health` every minute
      from two regions, alerting by email or phone. 200 with `{"ok":true}` is healthy; 503 means the database is unreachable.
- [ ] **Sentry** alert rule: a new issue, and an error rate above normal, sent to a mailbox someone reads.
- [ ] **Vercel Speed Insights** for real visitor speed from Ethiopia and Europe (check the Core Web Vitals monthly).
- [ ] **Neon** storage and connection alerts; check the restore window still covers what the client needs.
- [ ] **Privacy-respecting analytics** (for example Plausible or Vercel Web Analytics, no cookies). The privacy page must
      name whatever is chosen; the content security policy must allow its address (`src/lib/security-headers.ts`).
- [ ] **Dependency updates:** the plan called for Renovate. It is not set up (it is a GitHub app that needs your approval).
      Until then, run `pnpm outdated` monthly and update in a branch with the checks green.
- [ ] Monthly: review content and translations with the client; check Resend delivery reports.

## 9. After launch, in the first week

- [ ] Search Console: crawl errors, the sitemap accepted, old addresses redirecting rather than showing 404.
- [ ] Read Sentry for real errors and fix the top three.
- [ ] Check the rate-limit table is not growing without bound (`select count(*) from rate_limits;` should stay small).
- [ ] Decide with the client on Turnstile, Sentry source maps, and caching the coffee list if it becomes busy.
