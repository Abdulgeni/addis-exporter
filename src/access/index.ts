import type { Access, FieldAccess, Where } from 'payload'

// The signed-in user as far as access rules care. Payload's generated user type is wider.
export type AppUser = {
  id: number | string
  role?: 'admin' | 'buyer' | 'producer' | null
  approvedBuyer?: boolean | null
  producer?: number | string | { id: number | string } | null
} | null

const userOf = (req: { user?: unknown }): AppUser => (req.user as AppUser) ?? null

export const idOf = (v: number | string | { id: number | string } | null | undefined) =>
  v && typeof v === 'object' ? v.id : (v ?? null)

export const isAdmin: Access = ({ req }) => userOf(req)?.role === 'admin'
export const isAdminField: FieldAccess = ({ req }) => userOf(req)?.role === 'admin'
export const isLoggedIn: Access = ({ req }) => Boolean(userOf(req))
export const nobody: Access = () => false

/** Admins see everything; a signed-in user sees only documents whose `field` points at them. */
export const ownOrAdmin =
  (field: string): Access =>
  ({ req }) => {
    const u = userOf(req)
    if (!u) return false
    if (u.role === 'admin') return true
    return { [field]: { equals: u.id } } as Where
  }

/** Public read for published documents; admins read drafts too. */
export const publishedOrAdmin: Access = ({ req }) =>
  userOf(req)?.role === 'admin' ? true : ({ published: { equals: true } } as Where)

/** Lots: the public sees published lots; a producer also sees their own; admins see all. */
export const lotRead: Access = ({ req }) => {
  const u = userOf(req)
  if (u?.role === 'admin') return true
  const published = { published: { equals: true } } as Where
  const pid = idOf(u?.producer)
  if (u?.role === 'producer' && pid != null) return { or: [published, { producer: { equals: pid } }] } as Where
  return published
}

/** Lots: admins edit anything; a producer can edit only their own lots, and a hook limits which fields. */
export const lotUpdate: Access = ({ req }) => {
  const u = userOf(req)
  if (u?.role === 'admin') return true
  const pid = idOf(u?.producer)
  if (u?.role === 'producer' && pid != null) return { producer: { equals: pid } } as Where
  return false
}

/** Producer names and photos are public only when consent is on file AND the producer chose to show them. */
export const producerRead: Access = ({ req }) => {
  const u = userOf(req)
  if (u?.role === 'admin') return true
  const consented = { and: [{ showName: { equals: true } }, { consentOnFile: { equals: true } }] } as Where
  const pid = idOf(u?.producer)
  if (u?.role === 'producer' && pid != null) return { or: [consented, { id: { equals: pid } }] } as Where
  return consented
}

/** EUDR polygons: admins and approved buyers only (client decision 7). */
export const eudrRead: FieldAccess = ({ req }) => {
  const u = userOf(req)
  return u?.role === 'admin' || (u?.role === 'buyer' && u.approvedBuyer === true)
}
