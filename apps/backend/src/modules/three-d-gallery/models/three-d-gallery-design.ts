import { model } from "@medusajs/framework/utils"

const ThreeDGalleryDesign = model.define("three_d_gallery_design", {
  id: model.id().primaryKey(),
  title: model.text(),
  original_file_id: model.text(),
  original_file_name: model.text(),
  original_mime_type: model.text(),
  texture_file_id: model.text(),
  texture_url: model.text(),
  preview_image_url: model.text(),
  pdf_page: model.number().default(1),
  pdf_page_count: model.number().default(1),
  garment_model: model.enum(["tee", "crewneck", "sweater"]).default("tee"),
  garment_color: model.text().default("#222325"),
  print_side: model.enum(["front", "back"]).default("front"),
  print_position_x: model.float().default(0),
  print_position_y: model.float().default(0),
  print_scale: model.float().default(1),
  print_rotation: model.float().default(0),
  crop_json: model.json().nullable(),
  sort_order: model.number().default(0),
  is_published: model.boolean().default(false),
})

export default ThreeDGalleryDesign
