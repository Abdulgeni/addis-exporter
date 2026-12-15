import { APIError, type CollectionBeforeValidateHook } from 'payload'
import { changedKeys, producerEditProblem } from '@/lib/lot-edit'

/**
 * Runs before every other lot hook. A producer's update may carry only the fields they are allowed to edit; anything
 * else is refused outright (not silently dropped), so a script cannot slip a price or a publish flag through.
 */
export const producerLotGuard: CollectionBeforeValidateHook = ({ data, operation, originalDoc, req }) => {
  const user = req.user as { role?: string } | null
  if (user?.role !== 'producer') return data
  if (operation !== 'update') throw new APIError('Producers cannot create lots.', 403)
  const problem = producerEditProblem(changedKeys(data ?? {}, (originalDoc ?? {}) as Record<string, unknown>))
  if (problem) throw new APIError(problem, 403)
  return data
}
