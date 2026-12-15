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
    mimeTypes: ['image/png', 'image/jpeg', 'image/svg+xml', 'application/pdf'],
    crop: false,
    focalPoint: false,
  },
  fields: [{ name: 'owner', type: 'relationship', relationTo: 'users', index: true }],
}
