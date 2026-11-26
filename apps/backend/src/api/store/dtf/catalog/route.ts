import { DTF_COMMERCE_MODULE } from "../../../../modules/dtf_commerce"
import type DtfCommerceModuleService from "../../../../modules/dtf_commerce/service"
import { loadRegionalDtfRule, resolveDtfCurrency } from "../../../../modules/dtf_commerce/regional-pricing"
import type { MedusaResponse, AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import { DTF_GARMENT_DISCLAIMER } from "../../../../modules/dtf_commerce/pricing"
import { seedDefaultDtfCatalogWorkflow } from "../../../../workflows/dtf/seed-default-dtf-catalog"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { result } = await seedDefaultDtfCatalogWorkflow(req.scope).run({
    input: {},
  })

  const currency = resolveDtfCurrency(typeof req.query.countryCode === "string" ? req.query.countryCode : "us")
  const service = req.scope.resolve<DtfCommerceModuleService>(DTF_COMMERCE_MODULE)
  let pricingRule: Awaited<ReturnType<typeof loadRegionalDtfRule>> | null = null
  try { pricingRule = await loadRegionalDtfRule(service, currency, req.auth_context?.actor_id) } catch { /* Not configured: never substitute USD. */ }
  return res.status(200).json({
    disclaimer: DTF_GARMENT_DISCLAIMER,
    garmentIncluded: false,
    currencyCode: currency,
    shopifyEnabled: process.env.DTF_SHOPIFY_COMMERCE_ENABLED === "true",
    pricingRule,
    products: result.products,
  })
}
