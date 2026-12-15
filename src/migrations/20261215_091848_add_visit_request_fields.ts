import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

// IF NOT EXISTS: Payload's dev server may already have added these columns to a developer's database on its own.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "visit_requests" ADD COLUMN IF NOT EXISTS "confirmed_date" timestamp(3) with time zone;
  ALTER TABLE "visit_requests" ADD COLUMN IF NOT EXISTS "staff_note" varchar;
  ALTER TABLE "visit_requests" ADD COLUMN IF NOT EXISTS "locale" varchar;
  ALTER TABLE "visit_requests" ADD COLUMN IF NOT EXISTS "time_zone" varchar;
  ALTER TABLE "visit_requests" ADD COLUMN IF NOT EXISTS "consent_at" timestamp(3) with time zone;
  ALTER TABLE "visit_requests" ADD COLUMN IF NOT EXISTS "mail_status" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "visit_requests" DROP COLUMN IF EXISTS "confirmed_date";
  ALTER TABLE "visit_requests" DROP COLUMN IF EXISTS "staff_note";
  ALTER TABLE "visit_requests" DROP COLUMN IF EXISTS "locale";
  ALTER TABLE "visit_requests" DROP COLUMN IF EXISTS "time_zone";
  ALTER TABLE "visit_requests" DROP COLUMN IF EXISTS "consent_at";
  ALTER TABLE "visit_requests" DROP COLUMN IF EXISTS "mail_status";`)
}
