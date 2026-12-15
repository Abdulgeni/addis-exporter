import type { CollectionBeforeValidateHook, CollectionConfig } from 'payload'
import { isAdmin, isAdminField, isLoggedIn, ownOrAdmin } from '@/access'
import { auditAfterChange } from '@/hooks/audit'
import { setOwner } from '@/hooks/owner'
import { REQUEST_STATUSES, SAMPLE_CAP } from '@/lib/constants'
import { checkSampleBox, type LotForSample, type SampleItem } from '@/lib/sample-rules'

const validateBox: CollectionBeforeValidateHook = async ({ data, req }) => {
  const items = (data?.items ?? []) as SampleItem[]
  const ids = items.map((i) => (i.lot && typeof i.lot === 'object' ? i.lot.id : i.lot)).filter((v) => v != null)
  const found = ids.length
    ? await req.payload.find({
        collection: 'lots',
        where: { id: { in: ids } },
        limit: SAMPLE_CAP,
        depth: 0,
        overrideAccess: true,
        req,
      })
    : { docs: [] }
  const map = new Map<string, LotForSample>(found.docs.map((l) => [String(l.id), l as unknown as LotForSample]))
  const error = checkSampleBox(items, map)
  if (error) throw new Error(error)
  return data
}

export const SampleRequests: CollectionConfig = {
  slug: 'sample-requests',
  admin: { useAsTitle: 'email', defaultColumns: ['email', 'company', 'status', 'createdAt'] },
  access: { read: ownOrAdmin('requester'), create: isLoggedIn, update: isAdmin, delete: isAdmin },
  hooks: {
    beforeValidate: [validateBox],
    beforeChange: [setOwner('requester')],
    afterChange: [auditAfterChange('sample-requests')],
  },
  fields: [
    { name: 'requester', type: 'relationship', relationTo: 'users', index: true, access: { update: isAdminField } },
    { name: 'name', type: 'text', required: true },
    { name: 'company', type: 'text' },
    { name: 'email', type: 'email', required: true },
    { name: 'country', type: 'text', required: true },
    { name: 'shippingAddress', type: 'textarea', admin: { description: 'Where the courier delivers the box.' } },
    { name: 'message', type: 'textarea' },
    { name: 'locale', type: 'text', admin: { readOnly: true } },
    {
      name: 'consentAt',
      type: 'date',
      admin: { readOnly: true, description: 'When the buyer ticked the consent box on the public form.' },
    },
    {
      name: 'mailStatus',
      type: 'text',
      access: { read: isAdminField, create: isAdminField, update: isAdminField },
      admin: { readOnly: true, description: 'Whether the team email and the buyer confirmation were sent.' },
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: SAMPLE_CAP,
      fields: [
        { name: 'lot', type: 'relationship', relationTo: 'lots', required: true },
        { name: 'quantity', type: 'number', defaultValue: 1, min: 1, max: SAMPLE_CAP },
      ],
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      options: [...REQUEST_STATUSES],
      access: { create: isAdminField, update: isAdminField },
    },
    {
      name: 'courierNotes',
      type: 'textarea',
      access: { read: isAdminField, create: isAdminField, update: isAdminField },
    },
  ],
}
