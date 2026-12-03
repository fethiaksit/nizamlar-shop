import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { DTF_COMMERCE_MODULE } from "../../../../modules/dtf_commerce"
import type DtfCommerceModuleService from "../../../../modules/dtf_commerce/service"
import { saveDealerApplicationWorkflow } from "../../../../workflows/dtf/save-dealer-application"
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const service = req.scope.resolve<DtfCommerceModuleService>(DTF_COMMERCE_MODULE)
  const [application] = await service.listDtfDealerApplications({ customer_id: req.auth_context.actor_id }, { take: 1 })
  return res.json({ application: application ? { company_name: application.company_name, status: application.status, monthly_meters: application.monthly_meters } : null })
}
export async function POST(req: AuthenticatedMedusaRequest<{ company_name: string; monthly_meters: number; note: string }>, res: MedusaResponse) {
  const { result } = await saveDealerApplicationWorkflow(req.scope).run({ input: { ...req.validatedBody, customerId: req.auth_context.actor_id } })
  return res.status(201).json({ application: { status: result.status } })
}
