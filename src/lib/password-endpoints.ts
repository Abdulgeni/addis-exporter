import { after } from 'next/server'
import type { Endpoint } from 'payload'
import { LOCALES } from './constants'
import { finishReset, startReset } from './password-reset'
import { emailKey, overLimit } from './rate-limit-shared'
import { z } from './zod'

// These replace Payload's own /api/users/forgot-password and /api/users/reset-password, which have no rate limit, point
// the email at the admin screens, and log the person in on reset. Both the portal and the admin sign-in page call them.
const headers = { 'Cache-Control': 'no-store' }
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers })
const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

async function readJson(req: { headers: Headers; json?: () => Promise<unknown> }): Promise<Record<string, unknown>> {
  try {
    if (Number(req.headers.get('content-length') ?? 0) > 5_000) return {}
    const body = await req.json?.()
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

/** Runs after the response has gone, so a known and an unknown address take the same time to answer. */
async function defer(work: () => Promise<void>) {
  try {
    after(work)
  } catch {
    // Outside a web request (tests, scripts) there is nothing to defer to.
    await work()
  }
}

export const forgotPassword: Endpoint = {
  path: '/forgot-password',
  method: 'post',
  handler: async (req) => {
    const body = await readJson(req)
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const locale = LOCALES.find((l) => l === body.locale) ?? 'en'
    // Same answer whether or not the address has an account.
    const done = reply({ ok: true, message: 'Success' })
    if (!z.email().max(200).safeParse(email).success) return done
    const tooMany = await overLimit(req, req.payload, 'fp', 5, {
      key: emailKey('fp-mail', email),
      limit: 3,
      windowMs: 3_600_000,
    })
    if (tooMany) return reply({ ok: false, error: 'tooMany' }, 429)
    await defer(() => startReset(req.payload, email, { locale, siteUrl: siteUrl() }))
    return done
  },
}

export const resetPassword: Endpoint = {
  path: '/reset-password',
  method: 'post',
  handler: async (req) => {
    const body = await readJson(req)
    if (await overLimit(req, req.payload, 'rp', 10)) {
      return reply({ ok: false, error: 'tooMany' }, 429)
    }
    const token = typeof body.token === 'string' ? body.token : ''
    const password = typeof body.password === 'string' ? body.password : ''
    const result = await finishReset(req.payload, token, password)
    return result.ok ? reply({ ok: true }) : reply({ ok: false, error: result.error }, 400)
  },
}
