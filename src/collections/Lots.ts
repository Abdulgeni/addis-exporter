import type { CollectionConfig, Validate } from 'payload'
import { eudrRead, isAdmin, lotRead, lotUpdate } from '@/access'
import { auditAfterChange, auditAfterDelete } from '@/hooks/audit'
import { producerLotGuard } from '@/hooks/lot-guard'
import { FLAVOUR_AXES, LOT_STATUSES, PROCESSES, SIGN_OFF } from '@/lib/constants'

const publishNeedsSignOff: Validate<boolean | null | undefined, unknown, { signOffStatus?: string }> = (
  value,
  { siblingData },
) =>
  value && siblingData?.signOffStatus !== 'approved' ? 'A lot can be published only after sign-off is approved.' : true

export const Lots: CollectionConfig = {
  slug: 'lots',
  admin: { useAsTitle: 'lotId', defaultColumns: ['lotId', 'process', 'score', 'status', 'published'] },
  access: { read: lotRead, create: isAdmin, update: lotUpdate, delete: isAdmin },
  hooks: {
    beforeValidate: [
      producerLotGuard,
      ({ data }) => {
        if (!data) return data
        // Tokuma lots: the producer is exporter of record and sets the price (brief, global rules).
        return data.isTokuma ? { ...data, exporterOfRecord: 'producer', pricing: 'set-by-producer' } : data
      },
    ],
    afterChange: [auditAfterChange('lots')],
    afterDelete: [auditAfterDelete('lots')],
  },
  fields: [
    {
      name: 'lotId',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'For example TKM-AK-N-01.' },
    },
    { name: 'name', type: 'text', required: true, localized: true },
    { name: 'site', type: 'relationship', relationTo: 'sites' },
    { name: 'producer', type: 'relationship', relationTo: 'producers' },
    {
      name: 'isTokuma',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Tokuma lots always show the producer as exporter of record.' },
    },
    {
      name: 'exporterOfRecord',
      type: 'select',
      defaultValue: 'to-verify',
      options: [
        { label: 'Producer', value: 'producer' },
        { label: 'Addis Exporter', value: 'addis-exporter' },
        { label: 'To verify', value: 'to-verify' },
      ],
    },
    {
      name: 'pricing',
      type: 'select',
      defaultValue: 'on-request',
      options: [
        { label: 'Set by producer · price on request', value: 'set-by-producer' },
        { label: 'Price on request', value: 'on-request' },
      ],
    },
    { name: 'process', type: 'select', required: true, options: [...PROCESSES], index: true },
    { name: 'grade', type: 'text' },
    { name: 'score', type: 'number', min: 0, max: 100, index: true },
    {
      name: 'elevation',
      type: 'text',
      admin: { description: 'Leave empty or write "To verify" until the client confirms.' },
    },
    { name: 'harvest', type: 'text' },
    { name: 'notes', type: 'array', localized: true, fields: [{ name: 'note', type: 'text', required: true }] },
    { name: 'moisture', type: 'number', min: 0, max: 100 },
    { name: 'waterActivity', type: 'number', min: 0, max: 1 },
    { name: 'bags', type: 'number', min: 0 },
    { name: 'bagType', type: 'text' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'available',
      options: [...LOT_STATUSES],
      index: true,
    },
    { name: 'sampleAvailable', type: 'checkbox', defaultValue: false },
    {
      name: 'flavourProfile',
      type: 'group',
      fields: FLAVOUR_AXES.map((a) => ({ name: a, type: 'number' as const, min: 0, max: 10 })),
    },
    {
      name: 'illustrative',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description: 'Shows the "Illustrative" badge. Switch off only for a real, signed-off lot (client decision 1).',
      },
    },
    { name: 'photo', type: 'upload', relationTo: 'media' },
    {
      name: 'eudrPolygon',
      type: 'json',
      access: { read: eudrRead },
      admin: { description: 'GeoJSON. Never public (client decision 7).' },
    },
    { name: 'signOffStatus', type: 'select', defaultValue: 'draft', options: [...SIGN_OFF], index: true },
    { name: 'published', type: 'checkbox', defaultValue: false, index: true, validate: publishNeedsSignOff },
  ],
}
