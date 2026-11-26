import { MedusaError } from "@medusajs/framework/utils"
import type DtfCommerceModuleService from "./service"
import { mapPricingRuleRecord } from "./catalog-defaults"

export function resolveDtfCurrency(countryCode = "us"): "USD" | "TRY" {
  if (countryCode.toLowerCase() === "us") return "USD"
  if (countryCode.toLowerCase() === "tr") return "TRY"
  throw new MedusaError(MedusaError.Types.INVALID_DATA, "DTF region is not supported")
}

export async function loadRegionalDtfRule(service: DtfCommerceModuleService, currency: "USD" | "TRY", customerId?: string) {
  const rules = await service.listDtfPricingRules({ is_active: true, currency_code: currency }, { take: 100 })
  const applications = customerId ? await service.listDtfDealerApplications({ customer_id: customerId, status: "approved" }, { take: 1 }) : []
  const selected = selectRegionalRuleRecord(rules as unknown as Record<string, unknown>[], currency, applications[0])
  if (!selected) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Regional DTF pricing is not configured. Please request a quote.")
  }
  return mapPricingRuleRecord(selected)
}

export function selectRegionalRuleRecord<T extends Record<string, unknown>>(rows: T[], currency: "USD" | "TRY", application?: { status: string; pricing_rule_code?: string | null } | null): T | undefined {
  const matching = rows.filter((r) => r.is_active && r.currency_code === currency)
  if (application?.status === "approved" && application.pricing_rule_code) {
    const custom = matching.find((r) => r.code === application.pricing_rule_code && (r.gang_sheet_lengths_json as { audience?: string })?.audience === "dealer")
    if (custom) return custom
  }
  const retail = matching.filter((r) => (r.gang_sheet_lengths_json as { audience?: string })?.audience !== "dealer")
  return retail.length === 1 ? retail[0] : undefined
}
