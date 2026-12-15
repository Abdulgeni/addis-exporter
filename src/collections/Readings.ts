import type { Access, CollectionConfig, Where } from 'payload'
import { isAdmin } from '@/access'

const readingRead: Access = ({ req }) => {
  const u = req.user as { id: number | string; role?: string } | null
  if (!u) return false
  if (u.role === 'admin') return true
  return { 'shipment.contract.buyer': { equals: u.id } } as Where
}

// One row per device reading (every 30 minutes). Written by the webhook with overrideAccess.
export const Readings: CollectionConfig = {
  slug: 'readings',
  admin: { defaultColumns: ['shipment', 'at', 'temperatureC', 'humidityRH'] },
  // A device cannot have two readings at the same moment; this also makes a repeated webhook call harmless.
  indexes: [{ fields: ['shipment', 'at'], unique: true }],
  access: { read: readingRead, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'shipment', type: 'relationship', relationTo: 'shipments', required: true, index: true },
    { name: 'at', type: 'date', required: true, index: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'temperatureC', type: 'number' },
    { name: 'humidityRH', type: 'number', min: 0, max: 100 },
    { name: 'lat', type: 'number', min: -90, max: 90 },
    { name: 'lng', type: 'number', min: -180, max: 180 },
  ],
}
