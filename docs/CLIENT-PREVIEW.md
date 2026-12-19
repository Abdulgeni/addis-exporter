# Showing the preview to Addis Exporter

A short guide for the person sending the link, and a note that can be sent alongside it.

## Before the link goes out

1.  **Claim the admin account.** Payload gives the first account that signs up the admin role, so an `/admin`
    page with no accounts hands the site to whoever opens it first. Against the production database, once:

        pnpm seed:admin

    It asks for a password at the prompt, never echoes it, and refuses to run if an account already exists.
    The address defaults to `admin@addisexporter.com`; set `ADMIN_EMAIL` to use another.

2. **Check the production environment variables on Vercel**, not only in the local `.env`: `RESEND_API_KEY`,
   `MAIL_FROM`, `MAIL_TO`, and the five `S3_*` values for Cloudflare R2. Without Resend the sample, visit and
   quote forms fail in front of the client. Without R2 the jute bag designer loses every upload.

3. **Decide where `MAIL_TO` points.** If it is still a personal address, a test request from the client will
   not reach `coffee@addisexporter.com`.

4.  **Optional: let them into the portal.** The portal is the hardest part of the build to describe and the
    easiest to show, but it needs an account. Against the production database:

        PORTAL_DEMO=add pnpm seed:portal-demo

    It prints the sign-ins once. The demo lots are not published, so nothing new appears on the public site.
    Afterwards: `PORTAL_DEMO=remove pnpm seed:portal-demo`.

## What the client will see, and what it means

| On the site                                           | What it is                                                                                                          |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Four coffee lots with full passport pages             | Illustrative, and badged as such. Real lots come from the CMS.                                                      |
| Trace IQ voyages, charts and breach lists             | A simulation, labelled on the page. The webhook for real Ecotact units is built and waiting for their data format.  |
| Amharic and Afaan Oromoo pages in English             | No machine translation has been used anywhere. A notice at the top of each page says so.                            |
| Marked phrases reading "Awaiting from Addis Exporter" | A question for them, not an unfinished sentence: visiting hours, courier terms, the certificates list, ink colours. |
| The privacy and terms pages in square brackets        | Deliberately raw. These need their lawyer, and a draft that looks finished would be the more dangerous mistake.     |
| The logo                                              | Rebuilt as vectors from the old site. Their original artwork replaces it whenever they send it.                     |

## A note to send with the link

> Here is the new site, running live:
> **https://addis-exporter.vercel.app**
>
> It is a working build, not a slide deck — every page, form and tool on it actually runs. A few things are
> worth knowing before you click around.
>
> The four coffees in the offer list are illustrative samples so the pages have something to show. Each one has
> a full passport page, a flavour profile and a downloadable spec sheet, and you can put up to five in a sample
> box and send the request. Your real lots will come from the admin panel, where your team enters them.
>
> The container tracking under Tools is a simulation of a voyage from Addis Ababa, with temperature and
> humidity, alarm limits and a downloadable record. It is marked as simulated on the page. The connection for
> real Ecotact units is already built; it needs the data format from Ecotact to switch on.
>
> The site runs in English, Amharic and Afaan Oromoo. The Amharic and Oromo pages currently show English text,
> with a notice saying so. We have not machine-translated anything: those words should come from a translator
> you trust, and we would rather show English honestly than put rough Amharic in front of your buyers.
>
> You will also see a few short phrases marked **Awaiting from Addis Exporter**. Those are questions for you —
> visiting hours, the courier terms for samples, the certificates you want listed, the ink colours The Mill can
> print. The privacy and terms pages are still in square brackets on purpose; they need your lawyer before
> launch, and we did not want a draft to look settled.
>
> Have a look, and tell me what feels wrong. I would rather change it now than after it is on your own domain.

[PLACEHOLDER - client to confirm the address the preview link should be sent to, and whether the producer-facing
side should be shown in the same pass]
