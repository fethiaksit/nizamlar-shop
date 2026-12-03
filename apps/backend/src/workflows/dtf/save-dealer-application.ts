import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { MedusaError } from "@medusajs/framework/utils"
import { DTF_COMMERCE_MODULE } from "../../modules/dtf_commerce"
import type DtfCommerceModuleService from "../../modules/dtf_commerce/service"
interface Input { customerId: string; company_name?: string; monthly_meters?: number; note?: string; review?: { status: "approved" | "rejected"; pricing_rule_code?: string | null } }
const saveDealerApplicationStep = createStep("save-dealer-application", async (input: Input, { container }) => {
  const service = container.resolve<DtfCommerceModuleService>(DTF_COMMERCE_MODULE)
  const [existing] = await service.listDtfDealerApplications({ customer_id: input.customerId }, { take: 1 })
  if (input.review) {
    if (!existing) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Dealer application not found")
    if (input.review.pricing_rule_code) {
      const [rule] = await service.listDtfPricingRules({ code: input.review.pricing_rule_code, is_active: true }, { take: 1 })
      if (!rule || (rule.gang_sheet_lengths_json as { audience?: string })?.audience !== "dealer") throw new MedusaError(MedusaError.Types.INVALID_DATA, "Select an active private dealer tariff")
    }
    return new StepResponse(await service.updateDtfDealerApplications({ id: existing.id, ...input.review }))
  }
  if (existing?.status === "approved") throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "An approved application cannot be changed by the customer")
  const data = { customer_id: input.customerId, company_name: input.company_name!, monthly_meters: input.monthly_meters!, note: input.note || "", status: "pending" as const, pricing_rule_code: null }
  const saved = existing ? await service.updateDtfDealerApplications({ id: existing.id, ...data }) : await service.createDtfDealerApplications(data)
  return new StepResponse(saved)
})
export const saveDealerApplicationWorkflow = createWorkflow("save-dealer-application", (input: Input) => new WorkflowResponse(saveDealerApplicationStep(input)))
