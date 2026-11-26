import type { MedusaResponse, MedusaStoreRequest, AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import type { DtfQuoteRequestBody } from "../../../dtf-validators"
import { calculateDtfQuoteWorkflow } from "../../../../workflows/dtf/calculate-dtf-quote"
import { seedDefaultDtfCatalogWorkflow } from "../../../../workflows/dtf/seed-default-dtf-catalog"

export async function POST(
  req: AuthenticatedMedusaRequest<DtfQuoteRequestBody>,
  res: MedusaResponse
) {
  await seedDefaultDtfCatalogWorkflow(req.scope).run({ input: {} })

  const { result } = await calculateDtfQuoteWorkflow(req.scope).run({
    input: { ...req.validatedBody, customerId: req.auth_context?.actor_id },
  })

  return res.status(200).json({
    quote: result.quote,
    quoteSignature: result.quoteSignature,
  })
}
