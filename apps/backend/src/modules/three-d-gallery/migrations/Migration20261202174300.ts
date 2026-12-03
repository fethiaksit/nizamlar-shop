import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261202174300 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "three_d_gallery_design" ("id" text not null, "title" text not null, "original_file_id" text not null, "original_file_name" text not null, "original_mime_type" text not null, "texture_file_id" text not null, "texture_url" text not null, "preview_image_url" text not null, "pdf_page" integer not null default 1, "pdf_page_count" integer not null default 1, "garment_model" text check ("garment_model" in ('tee', 'crewneck', 'sweater')) not null default 'tee', "garment_color" text not null default '#222325', "print_side" text check ("print_side" in ('front', 'back')) not null default 'front', "print_position_x" real not null default 0, "print_position_y" real not null default 0, "print_scale" real not null default 1, "print_rotation" real not null default 0, "crop_json" jsonb null, "sort_order" integer not null default 0, "is_published" boolean not null default false, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "three_d_gallery_design_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_three_d_gallery_design_deleted_at" ON "three_d_gallery_design" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "three_d_gallery_design" cascade;`);
  }

}
