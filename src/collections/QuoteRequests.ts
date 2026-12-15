import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminField, isLoggedIn, ownOrAdmin } from '@/access'
import { auditAfterChange } from '@/hooks/audit'
import { setOwner } from '@/hooks/owner'
import { QUOTE_TYPES, REQUEST_STATUSES } from '@/lib/constants'

export const QuoteRequests: CollectionConfig = {
  slug: 'quote-requests',
  admin: { useAsTitle: 'email', defaultColumns: ['email', 'type', 'status', 'createdAt'] },
  access: { read: ownOrAdmin('requester'), create: isLoggedIn, update: isAdmin, delete: isAdmin },
  hooks: { beforeChange: [setOwner('requester')], afterChange: [auditAfterChange('quote-requests')] },
  fields: [
    { name: 'requester', type: 'relationship', relationTo: 'users', index: true, access: { update: isAdminField } },
    { name: 'type', type: 'select', required: true, options: [...QUOTE_TYPES] },
    { name: 'email', type: 'email', required: true },
    { name: 'spec', type: 'textarea', required: true },
    { name: 'files', type: 'relationship', relationTo: 'quote-files', hasMany: true, maxRows: 5 },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      options: [...REQUEST_STATUSES],
      access: { create: isAdminField, update: isAdminField },
    },
  ],
}
