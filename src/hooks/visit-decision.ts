import { APIError, type CollectionAfterChangeHook, type CollectionBeforeChangeHook } from 'payload'
import { sendDecision } from '@/lib/visit-service'

/** A visit cannot be approved without a confirmed date: the guest's email and calendar file are built from it. */
export const requireConfirmedDate: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (data?.status === 'approved' && !(data.confirmedDate ?? originalDoc?.confirmedDate)) {
    // isPublic: true makes the admin panel show this sentence instead of "Something went wrong".
    throw new APIError('Set the confirmed date before approving a visit.', 400, undefined, true)
  }
  return data
}

/**
 * When staff change a request to Approved or Declined, the guest is emailed once, with a calendar file.
 * Saving the status never depends on mail; the outcome is written to the request for staff to read.
 */
export const notifyOnDecision: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req }) => {
  if (operation !== 'update' || previousDoc?.status === doc.status) return doc
  if (doc.status !== 'approved' && doc.status !== 'declined') return doc
  // Read the stored record directly: the copy passed to this hook may leave out admin-only fields such as the token.
  const full = await req.payload
    .findByID({ collection: 'visit-requests', id: doc.id, depth: 0, overrideAccess: true, req })
    .catch(() => null)
  if (!full) return doc
  const result = await sendDecision(full as never, doc.status)
  await req.payload
    .update({
      collection: 'visit-requests',
      id: doc.id,
      data: { mailStatus: result },
      overrideAccess: true,
      req,
    })
    .catch(() => null)
  return doc
}
