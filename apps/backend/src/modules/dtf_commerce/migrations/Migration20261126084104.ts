import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261126084104 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "dtf_dealer_application" drop constraint if exists "dtf_dealer_application_customer_id_unique";`);
    this.addSql(`create table if not exists "dtf_dealer_application" ("id" text not null, "customer_id" text not null, "status" text check ("status" in ('pending', 'approved', 'rejected')) not null default 'pending', "company_name" text not null, "monthly_meters" real not null, "note" text not null, "pricing_rule_code" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "dtf_dealer_application_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_dtf_dealer_application_customer_id_unique" ON "dtf_dealer_application" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_dtf_dealer_application_deleted_at" ON "dtf_dealer_application" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "dtf_dealer_application" cascade;`);
  }

}
