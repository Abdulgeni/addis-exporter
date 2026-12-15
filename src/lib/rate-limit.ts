// A small in-memory limiter: N requests per window per key. It protects one server instance only; on Vercel each
// instance has its own memory, so M9 (hardening) replaces it with a shared store. Good enough to stop a single loop.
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

export const clientKey = (headers: Headers) =>
  (headers.get('x-forwarded-for') ?? headers.get('x-real-ip') ?? 'unknown').split(',')[0].trim()
