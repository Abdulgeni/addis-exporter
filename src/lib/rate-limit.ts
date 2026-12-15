// A small in-memory limiter: N requests per window per key. It protects one server instance only, which is enough to
// stop a single loop; rate-limit-shared.ts adds the Postgres counter that every instance shares.
const hits = new Map<string, number[]>()

export function allow(key: string, limit = 5, windowMs = 60_000, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= limit) {
    hits.set(key, recent)
    return false
  }
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k)
  return true
}

type Env = Record<string, string | undefined>

/**
 * Who is calling. Behind Cloudflare the host sees Cloudflare's address, so the visitor's own address comes from the
 * cf-connecting-ip header. Anyone can send that header straight to the host, so it is believed only when
 * TRUST_CF_CONNECTING_IP=1 is set, which belongs on a site whose origin accepts traffic from Cloudflare alone.
 */
export const clientKey = (headers: Headers, env: Env = process.env) => {
  if (env.TRUST_CF_CONNECTING_IP === '1') {
    const cf = headers.get('cf-connecting-ip')?.trim()
    if (cf) return cf
  }
  return (headers.get('x-forwarded-for') ?? headers.get('x-real-ip') ?? 'unknown').split(',')[0].trim()
}

/**
 * Lets a trusted caller (the load test, the end-to-end tests) skip the limits by sending the secret token from
 * RATE_LIMIT_BYPASS_TOKEN in the x-ratelimit-bypass header. With no token set nothing can skip them.
 */
export function bypassesLimits(headers: Headers, env: Env = process.env): boolean {
  const token = env.RATE_LIMIT_BYPASS_TOKEN
  const sent = headers.get('x-ratelimit-bypass')
  if (!token || token.length < 16 || !sent || sent.length !== token.length) return false
  let diff = 0
  for (let i = 0; i < token.length; i++) diff |= token.charCodeAt(i) ^ sent.charCodeAt(i)
  return diff === 0
}

/**
 * The cheap first check of a form route: runs before any parsing or database work, so a flood of broken requests is
 * refused as fast as a flood of good ones. It has a counter of its own (the name ends in -early), so the request is
 * not counted twice when the shared check that follows uses the same scope.
 */
export function overEarlyLimit(headers: Headers, scope: string, limit = 5, now = Date.now(), env: Env = process.env) {
  if (bypassesLimits(headers, env)) return false
  return !allow(`${scope}-early:${clientKey(headers, env)}`, limit, 60_000, now)
}
