import { describe, expect, it } from 'vitest'
import { Users } from '@/collections/Users'

type AnyFn = (args: unknown) => unknown
const hook = Users.hooks?.beforeChange?.[0] as unknown as AnyFn
const access = Users.access as Record<string, AnyFn>
const req = (user: unknown, total = 0) => ({ user, payload: { count: async () => ({ totalDocs: total }) } })

describe('Users collection', () => {
  it('makes the very first account an admin', async () => {
    const out = (await hook({ data: { email: 'a@b.c', role: 'buyer' }, operation: 'create', req: req(null, 0) })) as {
      role: string
    }
    expect(out.role).toBe('admin')
  })
  it('keeps the chosen role for later accounts', async () => {
    const out = (await hook({ data: { email: 'a@b.c', role: 'buyer' }, operation: 'create', req: req(null, 3) })) as {
      role: string
    }
    expect(out.role).toBe('buyer')
  })
  it('lets only admins into the admin panel', () => {
    expect(access.admin({ req: { user: { role: 'admin' } } })).toBe(true)
    expect(access.admin({ req: { user: { role: 'buyer' } } })).toBe(false)
    expect(access.admin({ req: { user: null } })).toBe(false)
  })
  it('limits buyers to their own account', () => {
    expect(access.read({ req: { user: { id: 7, role: 'buyer' } } })).toEqual({ id: { equals: 7 } })
    expect(access.read({ req: { user: { id: 1, role: 'admin' } } })).toBe(true)
    expect(access.read({ req: { user: null } })).toBe(false)
  })
  it('lets only admins create or delete accounts', () => {
    expect(access.create({ req: { user: { role: 'buyer' } } })).toBe(false)
    expect(access.delete({ req: { user: { role: 'admin' } } })).toBe(true)
  })
})
