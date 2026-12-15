import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import { allow, bypassesLimits, clientKey } from './rate-limit'

// A rate limit that every server instance shares, kept in the same Postgres database as everything else. One statement
// starts or advances the counter, so two requests that arrive together cannot both slip under the limit. Windows are
// fixed: the counter restarts when its window is older than windowMs.
type Db = { execute: (q: unknown) => Promise<{ rows: { count: number | string }[] }> }

export async function hitShared(payload: Payload, key: string, windowMs: number, now = Date.now()): Promise<number> {
  const db = (payload.db as unknown as { drizzle: Db }).drizzle
  const at = new Date(now).toISOString()
  const cutoff = new Date(now - windowMs).toISOString()
  const res = await db.execute(sql`
    INSERT INTO rate_limits (key, count, window_start, updated_at, created_at)
    VALUES (${key}, 1, ${at}::timestamptz, ${at}::timestamptz, ${at}::timestamptz)
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.window_start <= ${cutoff}::timestamptz THEN 1 ELSE rate_limits.count + 1 END,
      window_start = CASE WHEN rate_limits.window_start <= ${cutoff}::timestamptz THEN ${at}::timestamptz ELSE rate_limits.window_start END,
      updated_at = ${at}::timestamptz
    RETURNING count`)
  return Number(res.rows[0]?.count ?? 1)
}

/** Removes counters whose window ended more than a day ago. Run now and then, never on the request's critical path. */
export async function sweepShared(payload: Payload, now = Date.now()): Promise<void> {
  const db = (payload.db as unknown as { drizzle: Db }).drizzle
  const old = new Date(now - 24 * 60 * 60 * 1000).toISOString()
  await db.execute(sql`DELETE FROM rate_limits WHERE window_start < ${old}::timestamptz`)
}

/**
 * True when the request may go ahead. The per-instance check runs first because it is free and stops a single loop
 * without touching the database. If the database cannot be reached the shared check is skipped rather than blocking
 * every visitor, and the per-instance check still applies.
 */
export async function allowShared(
  payload: Payload,
  key: string,
  limit: number,
  windowMs = 60_000,
  now = Date.now(),
  sweepChance = 0.02,
): Promise<boolean> {
  if (!allow(key, limit, windowMs, now)) return false
  try {
    const count = await hitShared(payload, key, windowMs, now)
    if (Math.random() < sweepChance) sweepShared(payload, now).catch(() => {})
    return count <= limit
  } catch (e) {
    console.error(
      'shared rate limit unavailable, using the per-instance limit only',
      e instanceof Error ? e.message : e,
    )
    return true
  }
}

/** A stable key for an email address, so upper and lower case or stray spaces cannot dodge the limit. */
export const emailKey = (prefix: string, email: string) => `${prefix}:${email.trim().toLowerCase()}`

/**
 * Route helper: true when this request is over the limit and should be refused. Trusted callers with the bypass token
 * are never refused. `scope` names the route, `extra` adds a second key such as an email address with its own limit.
 */
export async function overLimit(
  req: { headers: Headers },
  payload: Payload,
  scope: string,
  limit: number,
  extra?: { key: string; limit: number; windowMs: number },
): Promise<boolean> {
  if (bypassesLimits(req.headers)) return false
  if (!(await allowShared(payload, `${scope}:${clientKey(req.headers)}`, limit))) return true
  if (extra && !(await allowShared(payload, extra.key, extra.limit, extra.windowMs))) return true
  return false
}
