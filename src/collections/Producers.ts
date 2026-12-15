import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminField, producerRead } from '@/access'
import { auditAfterChange, auditAfterDelete } from '@/hooks/audit'

export const Producers: CollectionConfig = {
  slug: 'producers',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'collective', 'consentOnFile', 'showName'] },
  access: { read: producerRead, create: isAdmin, update: isAdmin, delete: isAdmin },
  hooks: {
    // A name can never be shown without written consent on file (client decision 2).
    beforeValidate: [({ data }) => (data && !data.consentOnFile ? { ...data, showName: false } : data)],
    afterChange: [auditAfterChange('producers')],
    afterDelete: [auditAfterDelete('producers')],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'collective', type: 'text', admin: { description: 'For example Tokuma Coffee Farmers.' } },
    {
      name: 'consentOnFile',
      type: 'checkbox',
      defaultValue: false,
      access: { create: isAdminField, update: isAdminField },
      admin: { description: 'Tick only when the signed consent form is stored.' },
    },
    { name: 'consentFile', type: 'upload', relationTo: 'media', access: { read: isAdminField } },
    {
      name: 'showName',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Off by default. Needs consent on file; otherwise it is switched off on save.' },
    },
    { name: 'photos', type: 'upload', relationTo: 'media', hasMany: true },
    { name: 'notes', type: 'textarea', localized: true },
  ],
}
