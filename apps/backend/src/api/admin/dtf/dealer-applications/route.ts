import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { DTF_COMMERCE_MODULE } from "../../../../modules/dtf_commerce"
import type DtfCommerceModuleService from "../../../../modules/dtf_commerce/service"
import { saveDealerApplicationWorkflow } from "../../../../workflows/dtf/save-dealer-application"
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const service = req.scope.resolve<DtfCommerceModuleService>(DTF_COMMERCE_MODULE)
  const applications = await service.listDtfDealerApplications({}, { take: 100, order: { created_at: "DESC" } })
  return res.json({ applications })
}
export async function POST(req: AuthenticatedMedusaRequest<{ customer_id: string; status: "approved" | "rejected"; pricing_rule_code?: string | null }>, res: MedusaResponse) {
  const { customer_id, ...review } = req.validatedBody
  const { result } = await saveDealerApplicationWorkflow(req.scope).run({ input: { customerId: customer_id, review } })
  return res.json({ application: result })
}
