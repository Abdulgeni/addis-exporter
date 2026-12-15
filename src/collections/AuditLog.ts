import type { CollectionConfig } from 'payload'
import { isAdmin, nobody } from '@/access'

// Append-only. Rows are written by hooks with overrideAccess; nobody can edit or delete them in the admin or API.
export const AuditLog: CollectionConfig = {
  slug: 'audit-log',
  labels: { singular: 'Audit entry', plural: 'Audit log' },
  admin: { useAsTitle: 'docId', defaultColumns: ['collection', 'docId', 'action', 'user', 'createdAt'] },
  access: { read: isAdmin, create: nobody, update: nobody, delete: nobody },
  timestamps: true,
  fields: [
    { name: 'collection', type: 'text', required: true, index: true },
    { name: 'docId', type: 'text', required: true, index: true },
    { name: 'action', type: 'select', required: true, options: ['create', 'update', 'delete'] },
    { name: 'user', type: 'relationship', relationTo: 'users' },
    { name: 'diff', type: 'json' },
  ],
}
