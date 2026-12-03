import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { THREE_D_GALLERY_MODULE } from "../../../modules/three-d-gallery"
import type ThreeDGalleryModuleService from "../../../modules/three-d-gallery/service"
import { createGalleryDesign } from "../../../modules/three-d-gallery/gallery-operations"
import type { CreateGalleryDesignBody } from "../../three-d-gallery-validators"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const service = req.scope.resolve<ThreeDGalleryModuleService>(THREE_D_GALLERY_MODULE)
  const designs = await service.listThreeDGalleryDesigns({}, { order: { sort_order: "ASC", created_at: "DESC" }, take: 500 })
  return res.json({ designs })
}

export async function POST(req: AuthenticatedMedusaRequest<CreateGalleryDesignBody>, res: MedusaResponse) {
  const design = await createGalleryDesign(req.scope, req.validatedBody)
  return res.status(201).json({ design })
}

