import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

type Doc = Record<string, unknown>
const SKIP = new Set(['updatedAt', 'createdAt', 'id'])

/** Shallow, field-level diff; values are compared as JSON so nested edits are caught. */
export function shallowDiff(before: Doc | undefined, after: Doc | undefined) {
  const out: Record<string, { from: unknown; to: unknown }> = {}
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])
  for (const k of keys) {
    if (SKIP.has(k)) continue
    const a = before?.[k]
    const b = after?.[k]
    if (JSON.stringify(a) !== JSON.stringify(b)) out[k] = { from: a ?? null, to: b ?? null }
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
