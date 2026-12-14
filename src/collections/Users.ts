import type { Access, CollectionConfig } from 'payload'

export const ROLES = ['admin', 'buyer', 'producer'] as const
export type Role = (typeof ROLES)[number]

const isAdmin: Access = ({ req: { user } }) => user?.role === 'admin'
const isAdminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'admin') return true
  return { id: { equals: user.id } }
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: { useAsTitle: 'email', defaultColumns: ['email', 'name', 'role'] },
  access: {
    admin: ({ req: { user } }) => user?.role === 'admin',
    read: isAdminOrSelf,
    create: isAdmin,
    update: isAdminOrSelf,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [
      // The very first account becomes the admin, so the site owner can sign in after setup.
      async ({ data, operation, req }) => {
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
          if (totalDocs === 0) return { ...data, role: 'admin' }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text' },
    { name: 'company', type: 'text' },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'buyer',
      options: ROLES.map((r) => ({ label: r[0].toUpperCase() + r.slice(1), value: r })),
      access: { update: ({ req: { user } }) => user?.role === 'admin' },
      saveToJWT: true,
    },
  ],
}
