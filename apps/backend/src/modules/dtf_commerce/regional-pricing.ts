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

export function resolveDtfFixedPrice(spec: { base_price_cents: number; presets_json?: unknown }, currency: "USD" | "TRY", presetCode?: string, bundleCode?: string): number {
  type Prices = { base_price_cents?: number; sizes?: { code: string; price_cents: number }[]; bundles?: { code: string; price_cents: number }[] }
  const presets = (spec.presets_json || {}) as Prices & { regional_prices?: Record<string, Prices> }
  const source = currency === "USD" ? { ...presets, base_price_cents: spec.base_price_cents } : presets.regional_prices?.[currency]
  const cents = presetCode ? source?.sizes?.find((p) => p.code === presetCode)?.price_cents : bundleCode ? source?.bundles?.find((p) => p.code === bundleCode)?.price_cents : source?.base_price_cents
  if (!Number.isSafeInteger(cents) || (cents || 0) <= 0) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Independent regional product pricing is not configured")
  return cents!
}
