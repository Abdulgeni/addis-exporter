import type { CollectionConfig } from 'payload'

// Counters for the shared rate limit (src/lib/rate-limit-shared.ts). Nobody reads or writes them through Payload;
// the limiter updates the table directly in one atomic statement. The collection exists so the table is part of the
// schema and its migration.
const nobody = () => false

export const RateLimits: CollectionConfig = {
  slug: 'rate-limits',
  admin: { hidden: true },
  access: { read: nobody, create: nobody, update: nobody, delete: nobody },
  timestamps: true,
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true },
    { name: 'count', type: 'number', required: true, defaultValue: 0 },
    { name: 'windowStart', type: 'date', required: true },
  ],
}
