import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { DTF_COMMERCE_MODULE } from "../../modules/dtf_commerce"
import type DtfCommerceModuleService from "../../modules/dtf_commerce/service"
import { assertDtfReorderOwnership } from "../../modules/dtf_commerce/reorder"
import { loadRegionalDtfRule, resolveDtfCurrency } from "../../modules/dtf_commerce/regional-pricing"
import { calculateDtfTransferQuote, signDtfQuote } from "../../modules/dtf_commerce/pricing"
interface Input { customerId: string; orderId: string; itemId: string; quantity: number; countryCode: string }
const reorderDtfDesignStep = createStep("reorder-dtf-design", async (input: Input, { container }) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [order] } = await query.graph({ entity: "order", fields: ["id", "customer_id", "items.id", "items.variant_id", "items.metadata"], filters: { id: input.orderId } })
  const sourceId = assertDtfReorderOwnership(order, input.customerId, input.itemId)
  const line = order.items?.find((item) => item?.id === input.itemId)
  if (!line?.variant_id) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "The original product variant is unavailable")
  const service = container.resolve<DtfCommerceModuleService>(DTF_COMMERCE_MODULE)
  const [source] = await service.listDtfDesignAssets({ id: sourceId }, { take: 1 })
  if (!source || (source.product_type !== "custom_dtf" && source.product_type !== "gang_sheet")) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This design cannot be reordered automatically")
  const rule = await loadRegionalDtfRule(service, resolveDtfCurrency(input.countryCode), input.customerId)
  const quote = calculateDtfTransferQuote({ productType: source.product_type, unit: "in", width: Number(source.width_in), height: Number(source.height_in), quantity: input.quantity }, rule)
  const { id, created_at, updated_at, deleted_at, ...copy } = source
  void id; void created_at; void updated_at; void deleted_at
  const cloned = await service.createDtfDesignAssets({ ...copy, quantity: input.quantity, status: "quoted", verified_quote_json: quote as unknown as Record<string, unknown>, quote_signature: signDtfQuote(quote) })
  const signature = signDtfQuote(quote, cloned.id)
  await service.updateDtfDesignAssets({ id: cloned.id, quote_signature: signature })
  return new StepResponse({ designAssetId: cloned.id, quote, quoteSignature: signature, variantId: line.variant_id }, cloned.id)
}, async (id, { container }) => { if (id) await container.resolve<DtfCommerceModuleService>(DTF_COMMERCE_MODULE).deleteDtfDesignAssets(id) })
export const reorderDtfDesignWorkflow = createWorkflow("reorder-dtf-design", (input: Input) => new WorkflowResponse(reorderDtfDesignStep(input)))
