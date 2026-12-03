import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { THREE_D_GALLERY_MODULE } from "../../../modules/three-d-gallery"
import type ThreeDGalleryModuleService from "../../../modules/three-d-gallery/service"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const service = req.scope.resolve<ThreeDGalleryModuleService>(THREE_D_GALLERY_MODULE)
  const designs = await service.listThreeDGalleryDesigns({ is_published: true }, { order: { sort_order: "ASC", created_at: "ASC" }, take: 500 })
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120")
  return res.json({ designs: designs.map((design) => ({
    id: design.id,
    title: design.title,
    textureUrl: design.texture_url,
    previewImageUrl: design.preview_image_url,
    garmentModel: design.garment_model,
    garmentColor: design.garment_color,
    printSide: design.print_side,
    printPositionX: design.print_position_x,
    printPositionY: design.print_position_y,
    printScale: design.print_scale,
    printRotation: design.print_rotation,
    sortOrder: design.sort_order,
  })) })
}

