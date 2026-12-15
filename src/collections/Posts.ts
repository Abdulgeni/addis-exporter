import type { CollectionConfig, Validate } from 'payload'
import { isAdmin, publishedOrAdmin } from '@/access'
import { auditAfterChange, auditAfterDelete } from '@/hooks/audit'
import { LEGAL_REVIEW } from '@/lib/constants'

const needsLegalClearance: Validate<boolean | null | undefined, unknown, { legalReview?: string }> = (
  value,
  { siblingData },
) => (value && siblingData?.legalReview === 'pending' ? 'Legal review is pending. Clear it before publishing.' : true)

export const Posts: CollectionConfig = {
  slug: 'posts',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'published', 'publishedAt'] },
  access: { read: publishedOrAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  hooks: { afterChange: [auditAfterChange('posts')], afterDelete: [auditAfterDelete('posts')] },
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'excerpt', type: 'textarea', localized: true },
    { name: 'body', type: 'richText', localized: true },
    { name: 'heroPhoto', type: 'upload', relationTo: 'media' },
    { name: 'author', type: 'relationship', relationTo: 'users' },
    {
      name: 'legalReview',
      type: 'select',
      defaultValue: 'not-needed',
      options: [...LEGAL_REVIEW],
      admin: { description: 'Set to pending for any post that makes legal claims (EU PPWR, export documents).' },
    },
    { name: 'publishedAt', type: 'date' },
    { name: 'published', type: 'checkbox', defaultValue: false, index: true, validate: needsLegalClearance },
  ],
}
