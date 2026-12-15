import type { CollectionConfig } from 'payload'
import { isAdmin, ownOrAdmin } from '@/access'
import { auditAfterChange, auditAfterDelete } from '@/hooks/audit'

export const Contracts: CollectionConfig = {
  slug: 'contracts',
  admin: { useAsTitle: 'reference', defaultColumns: ['reference', 'buyer', 'status'] },
  access: { read: ownOrAdmin('buyer'), create: isAdmin, update: isAdmin, delete: isAdmin },
  hooks: { afterChange: [auditAfterChange('contracts')], afterDelete: [auditAfterDelete('contracts')] },
  fields: [
    {
      name: 'reference',
      type: 'text',
      required: true,
      unique: true,
      admin: { description: 'Terms reference, for example from the signed contract.' },
    },
    { name: 'buyer', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'lots', type: 'relationship', relationTo: 'lots', hasMany: true },
    { name: 'status', type: 'select', defaultValue: 'draft', options: ['draft', 'active', 'completed'] },
  ],
}
