import type { GlobalConfig } from 'payload'
import { isAdmin } from '@/access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  access: { read: () => true, update: isAdmin },
  fields: [
    { name: 'contactEmail', type: 'email', defaultValue: 'coffee@addisexporter.com', required: true },
    {
      name: 'phones',
      type: 'array',
      admin: { description: 'Leave empty until the client confirms which numbers to publish.' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'number', type: 'text', required: true },
      ],
    },
    {
      name: 'illustrativeNotice',
      type: 'text',
      localized: true,
      defaultValue: 'Illustrative sample data. Not an offer. [PLACEHOLDER — client to approve wording]',
    },
    {
      name: 'dhlNote',
      type: 'textarea',
      localized: true,
      defaultValue: 'Samples ship by DHL. [PLACEHOLDER — client to supply courier terms]',
    },
  ],
}
