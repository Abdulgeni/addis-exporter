import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

type Doc = Record<string, unknown>
const SKIP = new Set(['updatedAt', 'createdAt', 'id'])

// The record Payload hands back after a save may have its relationships filled in (a whole producer object) while the
// copy from before holds only the id. Both mean "the same producer", so compare ids, and treat missing and null alike.
function plain(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(plain)
  // A filled-in record has an id and timestamps. A row of an array field has an id too, but no timestamps, and its text must still be compared.
  if (v && typeof v === 'object' && 'id' in v && 'createdAt' in v) return (v as { id: unknown }).id
  return v ?? null
}

/** Shallow, field-level diff; values are compared as JSON so nested edits are caught. */
export function shallowDiff(before: Doc | undefined, after: Doc | undefined) {
  const out: Record<string, { from: unknown; to: unknown }> = {}
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])
  for (const k of keys) {
    if (SKIP.has(k)) continue
    const a = plain(before?.[k])
    const b = plain(after?.[k])
    if (JSON.stringify(a) !== JSON.stringify(b)) out[k] = { from: a, to: b }
  }
  return out
}

// Users use numeric ids with the Postgres adapter.
const userId = (req: { user?: unknown }) => (req.user as { id?: number } | null)?.id ?? null

export const auditAfterChange =
  (collection: string): CollectionAfterChangeHook =>
  async ({ doc, previousDoc, operation, req }) => {
    const diff = operation === 'create' ? { created: { from: null, to: doc.id } } : shallowDiff(previousDoc, doc)
    if (operation === 'update' && Object.keys(diff).length === 0) return doc
    await req.payload.create({
      collection: 'audit-log',
      data: { collection, docId: String(doc.id), action: operation, user: userId(req), diff },
      overrideAccess: true,
      req,
    })
    return doc
  }

export const auditAfterDelete =
  (collection: string): CollectionAfterDeleteHook =>
  async ({ doc, req }) => {
    await req.payload.create({
      collection: 'audit-log',
      data: { collection, docId: String(doc.id), action: 'delete', user: userId(req), diff: {} },
      overrideAccess: true,
      req,
    })
  }
