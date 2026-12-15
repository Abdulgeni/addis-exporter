import type { Payload } from 'payload'

/** The signed-in account as far as the portal cares. */
export type SessionUser = {
  id: number
  email: string
  name?: string | null
  company?: string | null
  role: 'admin' | 'buyer' | 'producer'
  approvedBuyer?: boolean | null
  producer?: number | { id: number } | null
}

/** Reads the sign-in cookie (or Authorization header) the same way the API does. Never throws: no session is `null`. */
export async function sessionUser(payload: Payload, headers: Headers): Promise<SessionUser | null> {
  try {
    const { user } = await payload.auth({ headers })
    return user ? (user as unknown as SessionUser) : null
  } catch {
    return null
  }
}
