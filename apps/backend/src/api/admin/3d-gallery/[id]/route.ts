import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { updateGalleryDesign } from "../../../../modules/three-d-gallery/gallery-operations"
import type { UpdateGalleryDesignBody } from "../../../three-d-gallery-validators"
import { deleteGalleryWorkflow } from "../../../../workflows/three-d-gallery/manage-gallery"

export async function PATCH(req: AuthenticatedMedusaRequest<UpdateGalleryDesignBody>, res: MedusaResponse) {
  const design = await updateGalleryDesign(req.scope, req.params.id, req.validatedBody)
  return res.json({ design })
}

export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await deleteGalleryWorkflow(req.scope).run({ input: { id: req.params.id } })
  return res.status(200).json({ id: req.params.id, deleted: true })
}

