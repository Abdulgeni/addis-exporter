# Trace IQ data feed (webhook)

Status: **provisional**. The shape below is ours, built so the site is ready. It is not Ecotact's format.
`[PLACEHOLDER — client to confirm with Ecotact: payload shape, who sends it, and how often]`.
The demo on `/tools/trace-iq` is simulated and does not use this endpoint.

## What it does

Ecotact's system (or a gateway the client runs) posts a batch of readings for one device. The site checks the
signature, finds the shipment that has that device id, and stores the readings. The buyer on the shipment's contract
(and admins) can then read them. Nobody else can.

## Setup

1. Choose a long random secret (at least 32 characters) and share it with Ecotact over a private channel.
2. Set `TRACE_IQ_WEBHOOK_SECRET` in `.env` (local) and in Vercel (production). With no secret the endpoint answers
   503 and stores nothing.
3. In `/admin`, open **Shipments** and create one with the device id exactly as Ecotact will send it, linked to the
   contract of the buyer who should see it.
4. Run `pnpm migrate` once (it adds a unique index so a reading cannot be stored twice).

## Request

`POST /api/trace-iq/webhook`

| Header                | Value                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------ |
| `Content-Type`        | `application/json`                                                                                     |
| `X-TraceIQ-Timestamp` | Seconds since 1970 (UTC) at the moment of sending                                                      |
| `X-TraceIQ-Signature` | `sha256=` followed by the lowercase hex HMAC-SHA256 of `<timestamp>.<raw body>`, keyed with the secret |

Body (at most 256 KB, at most 500 readings):

```json
{
  "deviceId": "TQ-0001",
  "readings": [{ "at": "2026-12-15T09:00:00Z", "temperatureC": 24.5, "humidityRH": 58, "lat": 9.03, "lng": 38.75 }]
}
```

- `deviceId`: letters, digits, dot, dash, underscore; up to 64 characters.
- `at`: ISO 8601 with a time zone (`Z` or an offset). Not older than 120 days and not more than 10 minutes ahead.
- Each reading needs at least one of `temperatureC` (-40 to 80), `humidityRH` (0 to 100), or a position
  (`lat` -90 to 90 and `lng` -180 to 180, always together). Unknown fields are refused.
- Sending the same reading twice is safe: one reading is kept per device and moment.
- If any reading in a request is refused, none of that request is stored.

## Answers

| Status | Meaning                                                                                |
| ------ | -------------------------------------------------------------------------------------- |
| 204    | Stored (or already stored)                                                             |
| 400    | Not JSON, wrong shape, or a reading time out of range (`index` tells which)            |
| 401    | Missing or wrong signature, or a timestamp more than 5 minutes from the server's clock |
| 404    | No shipment has this device id                                                         |
| 413    | Body over 256 KB                                                                       |
| 429    | More than 120 requests a minute from one address                                       |
| 500    | Server problem: send the same request again later                                      |
| 503    | The server has no secret set                                                           |

## Try it from Git Bash

```bash
SECRET='the-same-secret-as-in-.env'
BODY='{"deviceId":"TQ-0001","readings":[{"at":"'"$(date -u +%Y-%m-%dT%H:%M:%SZ)"'","temperatureC":24.5,"humidityRH":58}]}'
TS=$(date +%s)
SIG=$(printf '%s.%s' "$TS" "$BODY" | openssl dgst -sha256 -hmac "$SECRET" | sed 's/^.* //')
curl -i -X POST http://localhost:3000/api/trace-iq/webhook -H 'content-type: application/json' \
  -H "x-traceiq-timestamp: $TS" -H "x-traceiq-signature: sha256=$SIG" --data "$BODY"
```

A `204` means it worked. Run it again: still `204`, and the readings page shows one reading, not two.

## Reading the data back

`GET /api/shipments/<shipment id>/readings?from=<ISO date>&to=<ISO date>` returns
`{ "deviceId": "...", "readings": [{ "at", "temperatureC", "humidityRH", "lat", "lng" }] }` in time order, for a
signed-in buyer on the contract or an admin. Anyone else gets 401 or 404.
