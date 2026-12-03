import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { reorderGalleryWorkflow } from "../../../../workflows/three-d-gallery/manage-gallery"

export async function POST(req: AuthenticatedMedusaRequest<{ ids: string[] }>, res: MedusaResponse) {
  await reorderGalleryWorkflow(req.scope).run({ input: req.validatedBody })
  return res.json({ updated: req.validatedBody.ids.length })
}

