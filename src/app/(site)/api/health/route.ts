import config from '@payload-config'
import { sql } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

/**
 * For the uptime monitor: 200 when the site can reach its database, 503 when it cannot. It says nothing else (no
 * versions, no error text) so it is safe to leave public.
 */
export async function GET() {
  let ok = false
  try {
    const payload = await getPayload({ config })
    const db = (payload.db as unknown as { drizzle: { execute: (q: unknown) => Promise<unknown> } }).drizzle
    await db.execute(sql`select 1`)
    ok = true
  } catch {
    ok = false
  }
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } })
}
