import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { AuditLog } from './collections/AuditLog'
import { Contracts } from './collections/Contracts'
import { Lots } from './collections/Lots'
import { Media } from './collections/Media'
import { Posts } from './collections/Posts'
import { Producers } from './collections/Producers'
import { QuoteFiles } from './collections/QuoteFiles'
import { QuoteRequests } from './collections/QuoteRequests'
import { RateLimits } from './collections/RateLimits'
import { Readings } from './collections/Readings'
import { SampleRequests } from './collections/SampleRequests'
import { Shipments } from './collections/Shipments'
import { Sites } from './collections/Sites'
import { Subscribers } from './collections/Subscribers'
import { Users } from './collections/Users'
import { VisitRequests } from './collections/VisitRequests'
import { SiteSettings } from './globals/SiteSettings'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// Private quote uploads go to S3-compatible storage (Cloudflare R2 works) when these are set. Without them files stay on
// local disk, which is right for development and tests but is lost on a serverless host: set them before deploying.
const s3 = {
  bucket: process.env.S3_BUCKET,
  endpoint: process.env.S3_ENDPOINT,
  accessKeyId: process.env.S3_ACCESS_KEY_ID,
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
}
const useS3 = Boolean(s3.bucket && s3.endpoint && s3.accessKeyId && s3.secretAccessKey)

export default buildConfig({
  admin: {
    user: Users.slug,
    // No Gravatar: the default avatar would send a hash of each staff member's email address to a third party.
    avatar: 'default',
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' | Addis Exporter', icons: [{ url: '/brand/favicon.svg', type: 'image/svg+xml' }] },
    components: {
      graphics: { Logo: '/components/admin/AdminLogo', Icon: '/components/admin/AdminIcon' },
    },
  },
  collections: [
    Users,
    Media,
    Producers,
    Sites,
    Lots,
    SampleRequests,
    VisitRequests,
    QuoteFiles,
    QuoteRequests,
    Contracts,
    Shipments,
    Readings,
    Posts,
    Subscribers,
    AuditLog,
    RateLimits,
  ],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: 'Amharic', code: 'am' },
      { label: 'Afaan Oromoo', code: 'om' },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  secret: process.env.PAYLOAD_SECRET ?? '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL ?? '' },
    migrationDir: path.resolve(dirname, 'migrations'),
    // Dev servers sync the schema automatically; production and CI always use the committed migrations.
    push: process.env.NODE_ENV === 'development',
  }),
  plugins: useS3
    ? [
        s3Storage({
          collections: { 'quote-files': { prefix: 'quote-files' } },
          bucket: s3.bucket as string,
          config: {
            endpoint: s3.endpoint,
            region: process.env.S3_REGION || 'auto',
            credentials: { accessKeyId: s3.accessKeyId as string, secretAccessKey: s3.secretAccessKey as string },
            forcePathStyle: true,
          },
        }),
      ]
    : [],
  sharp,
})
