import type { MedusaResponse, MedusaStoreRequest, AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import type { SaveDtfGangSheetBody } from "../../../dtf-validators"
import { saveDtfGangSheetWorkflow } from "../../../../workflows/dtf/save-dtf-gang-sheet"
import { seedDefaultDtfCatalogWorkflow } from "../../../../workflows/dtf/seed-default-dtf-catalog"

export async function POST(
  req: AuthenticatedMedusaRequest<SaveDtfGangSheetBody>,
  res: MedusaResponse
) {
  await seedDefaultDtfCatalogWorkflow(req.scope).run({ input: {} })

  const { result } = await saveDtfGangSheetWorkflow(req.scope).run({
    input: { ...req.validatedBody, customerId: req.auth_context?.actor_id },
  })

  return res.status(201).json(result)
}
