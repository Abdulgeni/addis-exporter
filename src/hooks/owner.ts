import type { CollectionBeforeChangeHook } from 'payload'

/** On create, signed-in non-admins own what they create; admins may set the owner themselves. */
export const setOwner =
  (field: string): CollectionBeforeChangeHook =>
  ({ data, operation, req }) => {
    const user = req.user as { id: number | string; role?: string } | null
    if (operation === 'create' && user && user.role !== 'admin') return { ...data, [field]: user.id }
    return data
  }
