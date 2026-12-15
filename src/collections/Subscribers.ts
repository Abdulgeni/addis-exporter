import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access'
import { LOCALES } from '@/lib/constants'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  admin: { useAsTitle: 'email', defaultColumns: ['email', 'locale', 'confirmedAt'] },
  access: { read: isAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true },
    { name: 'locale', type: 'select', defaultValue: 'en', options: [...LOCALES] },
    { name: 'confirmedAt', type: 'date' },
    { name: 'token', type: 'text', hidden: true },
  ],
}
