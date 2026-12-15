import { type Access, type CollectionConfig, type FieldAccess, ValidationError } from 'payload'
import { forgotPassword, resetPassword } from '@/lib/password-endpoints'
import { PASSWORD_MESSAGES, passwordProblem } from '@/lib/password-policy'

export const ROLES = ['admin', 'buyer', 'producer'] as const
export type Role = (typeof ROLES)[number]

const isAdmin: Access = ({ req: { user } }) => user?.role === 'admin'
const isAdminField: FieldAccess = ({ req: { user } }) => user?.role === 'admin'
const isAdminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'admin') return true
  return { id: { equals: user.id } }
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    // Five wrong passwords lock the account for ten minutes (the same numbers Payload defaults to, written down so
    // they are a decision and not an accident). Sessions last two hours. The cookie is HttpOnly and SameSite=Lax,
    // so a page on another site cannot make the browser send it with a change request; Secure whenever the site is https.
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 2 * 60 * 60,
    cookies: { sameSite: 'Lax', secure: (process.env.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://') },
  },
  admin: { useAsTitle: 'email', defaultColumns: ['email', 'name', 'role'] },
  endpoints: [forgotPassword, resetPassword],
  access: {
    admin: ({ req: { user } }) => user?.role === 'admin',
    read: isAdminOrSelf,
    create: isAdmin,
    update: isAdminOrSelf,
    delete: isAdmin,
  },
  hooks: {
    // One password rule for staff in the admin, the reset page and the API. Payload keeps the password itself out of the
    // stored fields, so the rule is checked here on the way in rather than as a field.
    beforeValidate: [
      ({ data, req }) => {
        const password = (data as { password?: unknown } | undefined)?.password
        if (typeof password !== 'string' || password === '') return data
        const problem = passwordProblem(password, (data as { email?: string }).email)
        if (problem) {
          throw new ValidationError({ errors: [{ message: PASSWORD_MESSAGES[problem], path: 'password' }], req })
        }
        return data
      },
    ],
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
    {
      name: 'approvedBuyer',
      type: 'checkbox',
      defaultValue: false,
      access: { create: isAdminField, update: isAdminField },
      admin: { description: 'Approved buyers can see EUDR polygons on lots.' },
    },
    {
      name: 'producer',
      type: 'relationship',
      relationTo: 'producers',
      access: { create: isAdminField, update: isAdminField },
      admin: { description: 'For producer accounts: the producer this user speaks for.' },
    },
  ],
}
