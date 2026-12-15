import type { Access, CollectionConfig, Where } from 'payload'
import { isAdmin } from '@/access'
import { auditAfterChange } from '@/hooks/audit'

// A buyer sees a shipment only through a contract they are the buyer on.
const shipmentRead: Access = ({ req }) => {
  const u = req.user as { id: number | string; role?: string } | null
  if (!u) return false
  if (u.role === 'admin') return true
  return { 'contract.buyer': { equals: u.id } } as Where
}

export const Shipments: CollectionConfig = {
  slug: 'shipments',
  admin: { useAsTitle: 'deviceId', defaultColumns: ['deviceId', 'route', 'contract', 'status'] },
  access: { read: shipmentRead, create: isAdmin, update: isAdmin, delete: isAdmin },
  hooks: { afterChange: [auditAfterChange('shipments')] },
  fields: [
    { name: 'deviceId', type: 'text', required: true, unique: true, admin: { description: 'Trace IQ device id.' } },
    { name: 'route', type: 'text' },
    { name: 'contract', type: 'relationship', relationTo: 'contracts', required: true, index: true },
    { name: 'status', type: 'select', defaultValue: 'planned', options: ['planned', 'in-transit', 'delivered'] },
  ],
}
