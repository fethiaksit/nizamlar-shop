import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { DTF_COMMERCE_MODULE } from "../../modules/dtf_commerce"
import type DtfCommerceModuleService from "../../modules/dtf_commerce/service"
import { resolveDtfFixedPrice, loadRegionalDtfRule } from "../../modules/dtf_commerce/regional-pricing"
import { calculateDtfTransferQuote, type DtfProductType } from "../../modules/dtf_commerce/pricing"
import { assertDtfCheckoutQuote } from "../../modules/dtf_commerce/checkout-quote"
const validateDtfCartStep = createStep("validate-dtf-cart", async (input: { cartId: string }, { container }) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [cart] } = await query.graph({ entity: "cart", fields: ["id", "currency_code", "customer_id", "items.*"], filters: { id: input.cartId } })
  if (!cart) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Cart not found")
  const items = (cart.items || []).filter((i) => i?.metadata?.dtf_transfer === true)
  if (!items.length) return new StepResponse({ validated: true })
  const currency = cart.currency_code.toUpperCase()
  if (currency !== "USD" && currency !== "TRY") throw new MedusaError(MedusaError.Types.INVALID_DATA, "Unsupported DTF cart currency")
  const service = container.resolve<DtfCommerceModuleService>(DTF_COMMERCE_MODULE)
  const rule = await loadRegionalDtfRule(service, currency, cart.customer_id || undefined)
  for (const item of items) {
    if (!item) continue
    const meta = item.metadata || {}
    let bundleBasePriceCents: number | undefined
    if (meta.dtf_product_type === "dtf_bundle") {
      const [spec] = await service.listDtfProductSpecs({ product_type: "dtf_bundle", is_published: true }, { take: 1 })
      bundleBasePriceCents = resolveDtfFixedPrice(spec || { base_price_cents: 0 }, currency)
    }
    const quote = calculateDtfTransferQuote({ bundleBasePriceCents, productType: meta.dtf_product_type as DtfProductType, unit: "in", width: Number(meta.width_in), height: Number(meta.height_in), quantity: Number(item.quantity) }, rule)
    assertDtfCheckoutQuote({ quote, signature: String(meta.dtf_quote_signature || ""), designAssetId: typeof meta.design_asset_id === "string" ? meta.design_asset_id : undefined, currency, unitPrice: Number(item.unit_price), quantity: Number(item.quantity) })
  }
  return new StepResponse({ validated: true })
})
export const validateDtfCartWorkflow = createWorkflow("validate-dtf-cart", (input: { cartId: string }) => new WorkflowResponse(validateDtfCartStep(input)))
