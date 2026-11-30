import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "company_info" ADD COLUMN "social_facebook" varchar;
  ALTER TABLE "company_info" ADD COLUMN "social_instagram" varchar;
  ALTER TABLE "company_info" ADD COLUMN "social_whatsapp" varchar;
  ALTER TABLE "company_info" ADD COLUMN "social_telegram" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "company_info" DROP COLUMN "social_facebook";
  ALTER TABLE "company_info" DROP COLUMN "social_instagram";
  ALTER TABLE "company_info" DROP COLUMN "social_whatsapp";
  ALTER TABLE "company_info" DROP COLUMN "social_telegram";`)
}
