import path from 'node:path'
import type { CollectionConfig } from 'payload'
import { isAdmin, isLoggedIn, ownOrAdmin } from '@/access'
import { setOwner } from '@/hooks/owner'

// Private uploads attached to quote requests (bag artwork, logos). Never public, unlike Media.
export const QuoteFiles: CollectionConfig = {
  slug: 'quote-files',
  admin: { useAsTitle: 'filename' },
  access: { read: ownOrAdmin('owner'), create: isLoggedIn, update: isAdmin, delete: isAdmin },
  hooks: { beforeChange: [setOwner('owner')] },
  upload: {
    // The site stores only pictures it has re-encoded itself (an SVG is stored as a PNG), so only these two types exist.
    mimeTypes: ['image/png', 'image/jpeg'],
    // Local disk is for development and tests. Production keeps files in S3-compatible storage (see payload.config.ts).
    staticDir: path.resolve(process.cwd(), '.uploads', 'quote-files'),
    crop: false,
    focalPoint: false,
  },
  fields: [
    // Added by the S3 storage plugin when it is on. Declared here so the database has the same columns with or without it.
    {
      name: 'prefix',
      type: 'text',
      admin: {
        disableBulkEdit: true,
        disableGroupBy: true,
        disableListColumn: true,
        disableListFilter: true,
        hidden: true,
        readOnly: true,
      },
    },
    {
      name: '_objectKey',
      type: 'text',
      admin: {
        disableBulkEdit: true,
        disableGroupBy: true,
        disableListColumn: true,
        disableListFilter: true,
        hidden: true,
        readOnly: true,
      },
    },
    { name: 'owner', type: 'relationship', relationTo: 'users', index: true },
    {
      name: 'kind',
      type: 'select',
      options: ['preview', 'logo', 'attachment'],
      admin: { description: 'Which upload field the visitor used.' },
    },
    {
      name: 'originalName',
      type: 'text',
      admin: { readOnly: true, description: 'The name the visitor gave it, cleaned.' },
    },
  ],
}
