import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

// Written to be safe to run twice: Payload's dev server may already have added these to a developer's database.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DO $$ BEGIN
    CREATE TYPE "public"."enum_quote_files_kind" AS ENUM('preview', 'logo', 'attachment');
   EXCEPTION WHEN duplicate_object THEN NULL;
   END $$;
  ALTER TABLE "quote_files" ADD COLUMN IF NOT EXISTS "kind" "enum_quote_files_kind";
  ALTER TABLE "quote_files" ADD COLUMN IF NOT EXISTS "original_name" varchar;
  ALTER TABLE "quote_files" ADD COLUMN IF NOT EXISTS "prefix" varchar;
  ALTER TABLE "quote_files" ADD COLUMN IF NOT EXISTS "_objectkey" varchar;
  ALTER TABLE "quote_requests" ADD COLUMN IF NOT EXISTS "name" varchar;
  ALTER TABLE "quote_requests" ADD COLUMN IF NOT EXISTS "company" varchar;
  ALTER TABLE "quote_requests" ADD COLUMN IF NOT EXISTS "design" jsonb;
  ALTER TABLE "quote_requests" ADD COLUMN IF NOT EXISTS "locale" varchar;
  ALTER TABLE "quote_requests" ADD COLUMN IF NOT EXISTS "consent_at" timestamp(3) with time zone;
  ALTER TABLE "quote_requests" ADD COLUMN IF NOT EXISTS "mail_status" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "quote_files" DROP COLUMN IF EXISTS "kind";
  ALTER TABLE "quote_files" DROP COLUMN IF EXISTS "original_name";
  ALTER TABLE "quote_files" DROP COLUMN IF EXISTS "prefix";
  ALTER TABLE "quote_files" DROP COLUMN IF EXISTS "_objectkey";
  ALTER TABLE "quote_requests" DROP COLUMN IF EXISTS "name";
  ALTER TABLE "quote_requests" DROP COLUMN IF EXISTS "company";
  ALTER TABLE "quote_requests" DROP COLUMN IF EXISTS "design";
  ALTER TABLE "quote_requests" DROP COLUMN IF EXISTS "locale";
  ALTER TABLE "quote_requests" DROP COLUMN IF EXISTS "consent_at";
  ALTER TABLE "quote_requests" DROP COLUMN IF EXISTS "mail_status";
  DROP TYPE IF EXISTS "public"."enum_quote_files_kind";`)
}
