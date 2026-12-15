# Portal (M8)

The portal is at `/en/portal` (and `/am`, `/om`). Buyers and producers sign in there. Staff use `/admin`.

## Who can do what

| Role     | Sees                                                                                                | Can change                                                    |
| -------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Buyer    | Own contracts, shipments with Trace IQ readings, and the sample, visit and quote requests they sent | Nothing. Their own name and company only, through staff       |
| Producer | Own producer record and own lots, including unpublished ones                                        | Bags and availability of own lots. Everything else is refused |
| Staff    | Everything, in `/admin`                                                                             | Everything                                                    |

"Sees" is enforced in the data layer (collection access rules), not only on the pages. The tests sign in as each role
and try to read and change each other's data.

## Creating accounts

There is no public sign-up. Accounts are made by staff in `/admin`.

1. **Users**: add the person, set the role (`buyer` or `producer`). For a producer, also set **Producer** to their record.
   The very first account ever created becomes the admin, so create your own first.
2. **Buyer**: add a **Contract** (buyer, lots, status), then a **Shipment** with the exact Trace IQ device id and that contract.
   The buyer then sees the shipment and its readings. See `docs/TRACE-IQ-WEBHOOK.md` for how readings arrive.
3. **Password reset**: people can reset their own password at `/en/portal/forgot` (one-time link, valid for an hour), and staff can still set a new one on the user in `/admin`. Passwords must be 12 to 128 characters; see `docs/HARDENING.md`.

## Sign-in security

- Five wrong passwords lock the account for ten minutes. The message does not say whether the email exists.
- A session lasts two hours. The cookie is `HttpOnly` and `SameSite=Lax`, and `Secure` when `NEXT_PUBLIC_SITE_URL` is https.
- Portal pages are never cached and ask search engines not to index them.
- Not found and not yours look the same (404), so a page cannot be used to find out which shipments exist.

## What a producer may edit

Only **bags** and **availability** (`available`, `reserved`, `sold`) on their own lots. A request that also carries any other
field (price setting, publishing, sign-off, exporter of record, the producer, the name...) is refused with 403 and nothing is saved.
Every change, and who made it, is written to the **Audit log** in `/admin`.

## Requests

A sample, visit or quote request sent while signed in belongs to that account and appears in the buyer's portal.
A request sent while signed out belongs to nobody and is not shown in any portal.

## Demo data

To see the portal working, on a development or staging database (never a live one):

```bash
PORTAL_DEMO=add pnpm seed:portal-demo
```

It creates two buyers, two producers with three lots, two contracts, two shipments with readings and one visit request, and prints random
passwords once. The demo lots are not published, so nothing appears on the public site. Remove everything again with:

```bash
PORTAL_DEMO=remove pnpm seed:portal-demo
```

To run the signed-in browser tests against it: `PORTAL_DEMO_OUT=/tmp/portal-demo.json` when adding, then
`E2E_PORTAL_FILE=/tmp/portal-demo.json pnpm test:e2e tests/e2e/portal-signed-in.spec.ts`.

## To confirm with the client

- Which lot fields producers may edit. Bags and availability are a safe starting point, not an agreed list.
- Whether producers may change their own consent and public-name settings (today: staff only).
- How visit and sample bookings relate to producers. The producer page shows a placeholder.
- Whether buyers need limits for temperature and humidity per contract. The portal shows the readings without limits.
- Self-service password reset by email (needs the mail provider in production).
