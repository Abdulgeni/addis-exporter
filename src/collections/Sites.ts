import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access'
import { auditAfterChange, auditAfterDelete } from '@/hooks/audit'
import { PROCESSES } from '@/lib/constants'

export const Sites: CollectionConfig = {
  slug: 'sites',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'kind', 'place'] },
  access: { read: () => true, create: isAdmin, update: isAdmin, delete: isAdmin },
  hooks: { afterChange: [auditAfterChange('sites')], afterDelete: [auditAfterDelete('sites')] },
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'name', type: 'text', required: true },
    {
      name: 'kind',
      type: 'text',
      required: true,
      localized: true,
      admin: { description: 'For example Washing station.' },
    },
    { name: 'place', type: 'text', required: true, localized: true },
    {
      name: 'zone',
      type: 'group',
      admin: { description: 'Station or zone level only. Never a farm gate (client decision 2).' },
      fields: [
        { name: 'label', type: 'text', localized: true },
        { name: 'lat', type: 'number', min: -90, max: 90, validate: coarse },
        { name: 'lng', type: 'number', min: -180, max: 180, validate: coarse },
      ],
    },
    { name: 'processes', type: 'select', hasMany: true, options: [...PROCESSES] },
    { name: 'facts', type: 'array', localized: true, fields: [{ name: 'fact', type: 'text', required: true }] },
    { name: 'photos', type: 'upload', relationTo: 'media', hasMany: true },
  ],
}

/** Map pins stay coarse: at most two decimals is roughly a 1 km zone. */
function coarse(value: number | null | undefined) {
  if (value == null) return true
  return Math.abs(Math.round(value * 100) / 100 - value) < 1e-9 || 'Use at most 2 decimals (zone level, about 1 km).'
}
