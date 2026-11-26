import type { MedusaStoreRequest, MedusaResponse } from "@medusajs/framework/http"
import { validateDtfCartWorkflow } from "../../../../workflows/dtf/validate-dtf-cart"
export async function POST(req: MedusaStoreRequest<{ cartId: string }>, res: MedusaResponse) {
  const { result } = await validateDtfCartWorkflow(req.scope).run({ input: req.validatedBody })
  return res.json(result)
}
