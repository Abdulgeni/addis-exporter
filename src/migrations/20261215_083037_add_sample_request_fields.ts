import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sample_requests" ADD COLUMN "shipping_address" varchar;
  ALTER TABLE "sample_requests" ADD COLUMN "message" varchar;
  ALTER TABLE "sample_requests" ADD COLUMN "locale" varchar;
  ALTER TABLE "sample_requests" ADD COLUMN "consent_at" timestamp(3) with time zone;
  ALTER TABLE "sample_requests" ADD COLUMN "mail_status" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sample_requests" DROP COLUMN "shipping_address";
  ALTER TABLE "sample_requests" DROP COLUMN "message";
  ALTER TABLE "sample_requests" DROP COLUMN "locale";
  ALTER TABLE "sample_requests" DROP COLUMN "consent_at";
  ALTER TABLE "sample_requests" DROP COLUMN "mail_status";`)
}
