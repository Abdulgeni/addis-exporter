/**
 * What a producer may change on their own lots from the portal. Everything else (price, sign-off, publishing,
 * who the exporter of record is, which producer owns the lot) stays with Addis Exporter staff.
 * To confirm with the client: this short list is a safe starting point, not an agreed one.
 */
export const PRODUCER_LOT_FIELDS = ['bags', 'status'] as const

const allowed = new Set<string>(PRODUCER_LOT_FIELDS)

/** `null` when every changed field is one a producer may edit (or nothing changed), otherwise a message naming what is not allowed. */
export function producerEditProblem(changedKeys: string[]): string | null {
  const bad = changedKeys.filter((k) => !allowed.has(k))
  if (bad.length > 0)
    return `Producers can change only ${PRODUCER_LOT_FIELDS.join(' and ')}. Not allowed: ${bad.join(', ')}.`
  return null
}

const IGNORED = new Set(['id', 'createdAt', 'updatedAt'])

// Missing, null and empty list all mean "nothing here", so a form that sends `null` for an empty field is not a change.
const norm = (v: unknown) => (v === undefined || v === null || (Array.isArray(v) && v.length === 0) ? null : v)
const same = (a: unknown, b: unknown) => JSON.stringify(norm(a)) === JSON.stringify(norm(b))

/**
 * Payload hands update hooks the whole record with the incoming values merged in, so "which fields did the caller
 * change" means "which fields differ from what is stored". Sending a field with its current value changes nothing.
 */
export function changedKeys(incoming: Record<string, unknown>, stored: Record<string, unknown>): string[] {
  return Object.keys(incoming).filter((k) => !IGNORED.has(k) && !same(incoming[k], stored[k]))
}
