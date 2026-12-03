import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { DTF_COMMERCE_MODULE } from "../../modules/dtf_commerce"
import type DtfCommerceModuleService from "../../modules/dtf_commerce/service"
import { isCapturedDtfOrder } from "../../modules/dtf_commerce/medusa-production"
import { verifyDtfQuoteSignature, type DtfVerifiedQuote } from "../../modules/dtf_commerce/pricing"
const syncMedusaDtfProductionStep = createStep("sync-medusa-dtf-production", async (input: { orderId: string }, { container }) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [order] } = await query.graph({ entity: "order", fields: ["id", "status", "email", "currency_code", "total", "items.*", "shipping_address.*", "payment_collections.*"], filters: { id: input.orderId } })
  if (!order || !isCapturedDtfOrder({ status: order.status, total: Number(order.total), collections: (order.payment_collections || []).filter(Boolean).map((p) => ({ status: p!.status, captured_amount: Number(p!.captured_amount), refunded_amount: Number(p!.refunded_amount) })) })) return new StepResponse({ created: 0 })
  const service = container.resolve<DtfCommerceModuleService>(DTF_COMMERCE_MODULE)
  let created = 0
  for (const item of order.items || []) {
    const meta = item?.metadata
    if (!item || meta?.dtf_transfer !== true || typeof meta.design_asset_id !== "string") continue
    const reference = `MEDUSA-${order.id}-${item.id}`
    const [existing] = await service.listDtfProductionJobs({ production_ref: reference }, { take: 1 })
    if (existing) continue
    const [asset] = await service.listDtfDesignAssets({ id: meta.design_asset_id }, { take: 1 })
    if (!asset) continue
    const quote = asset.verified_quote_json as unknown as DtfVerifiedQuote
    if (!verifyDtfQuoteSignature(quote, String(meta.dtf_quote_signature || ""), asset.id) || quote.currencyCode.toLowerCase() !== order.currency_code.toLowerCase() || quote.quantity !== Number(item.quantity) || quote.discountedUnitCents !== Math.round(Number(item.unit_price) * 100)) continue
    await service.createDtfProductionJobs({ production_ref: reference, source_channel: "medusa", external_order_id: order.id, customer_email: order.email || null, payment_verified: true, state: "payment_confirmed", design_asset_id: asset.id, product_type: asset.product_type, width_in: Number(asset.width_in), height_in: Number(asset.height_in), quantity: Number(item.quantity), currency_code: quote.currencyCode, total_cents: quote.subtotalCents, shipping_country: order.shipping_address?.country_code?.toUpperCase() || "TR", shipping_state: order.shipping_address?.province || null, shipping_zip: order.shipping_address?.postal_code || null, line_items_json: { items: [item] }, history_json: { events: [{ at: new Date().toISOString(), state: "payment_confirmed", source: "medusa_verified_capture" }] } })
    await service.updateDtfDesignAssets({ id: asset.id, status: "ordered" })
    created++
  }
  return new StepResponse({ created })
})
export const syncMedusaDtfProductionWorkflow = createWorkflow("sync-medusa-dtf-production", (input: { orderId: string }) => new WorkflowResponse(syncMedusaDtfProductionStep(input)))
