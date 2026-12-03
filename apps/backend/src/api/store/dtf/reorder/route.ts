import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { reorderDtfDesignWorkflow } from "../../../../workflows/dtf/reorder-dtf-design"
export async function POST(req: AuthenticatedMedusaRequest<{ orderId: string; itemId: string; quantity: number; countryCode: string }>, res: MedusaResponse) {
  const { result } = await reorderDtfDesignWorkflow(req.scope).run({ input: { ...req.validatedBody, customerId: req.auth_context.actor_id } })
  return res.status(201).json(result)
}
