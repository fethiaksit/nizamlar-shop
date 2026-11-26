import type { MedusaRequest, MedusaResponse, MedusaNextFunction } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { validateDtfCartWorkflow } from "../workflows/dtf/validate-dtf-cart"
export async function validateDtfPaymentCart(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data: links } = await query.graph({ entity: "cart_payment_collection", fields: ["cart_id"], filters: { payment_collection_id: req.params.id } })
    for (const link of links) await validateDtfCartWorkflow(req.scope).run({ input: { cartId: link.cart_id } })
    next()
  } catch (error) { next(error) }
}
export async function validateDtfCompletionCart(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  try { await validateDtfCartWorkflow(req.scope).run({ input: { cartId: req.params.id } }); next() } catch (error) { next(error) }
}
