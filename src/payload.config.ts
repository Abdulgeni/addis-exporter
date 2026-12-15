import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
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
import { Readings } from './collections/Readings'
import { SampleRequests } from './collections/SampleRequests'
import { Shipments } from './collections/Shipments'
import { Sites } from './collections/Sites'
import { Subscribers } from './collections/Subscribers'
import { Users } from './collections/Users'
import { VisitRequests } from './collections/VisitRequests'
import { SiteSettings } from './globals/SiteSettings'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  admin: {
    user: Users.slug,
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
  sharp,
})
