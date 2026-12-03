import { calculateDtfTransferQuote, DEFAULT_DTF_PRICING_RULE, signDtfQuote, verifyDtfQuoteSignature } from "../pricing"
import { mapPricingRuleRecord } from "../catalog-defaults"
import { resolveDtfCurrency } from "../regional-pricing"

describe("regional DTF pricing", () => {
  it("selects currency by supported country and rejects unknown regions", () => {
    expect(resolveDtfCurrency("tr")).toBe("TRY")
    expect(resolveDtfCurrency("us")).toBe("USD")
    expect(() => resolveDtfCurrency("xx")).toThrow()
  })
  it("uses independently configured TRY meter tiers on total ordered length", () => {
    const rule = mapPricingRuleRecord({ ...DEFAULT_DTF_PRICING_RULE, code: "tr_test", currency_code: "TRY", gang_sheet_lengths_json: { tiers: [], meter_tiers: [{ min_meters: 0, price_per_meter_cents: 10000 }, { min_meters: 5, price_per_meter_cents: 8000 }] }, quantity_tiers_json: [] })
    const quote = calculateDtfTransferQuote({ productType: "gang_sheet", unit: "cm", width: 55.88, height: 100, quantity: 5 }, rule)
    expect(quote.currencyCode).toBe("TRY")
    expect(quote.subtotalCents).toBe(40000)
    expect(quote.discountPercent).toBe(0)
    expect(verifyDtfQuoteSignature({ ...quote, currencyCode: "USD" }, signDtfQuote(quote))).toBe(false)
  })
  it("refuses TRY gang sheet quotes without independently configured meter prices", () => {
    expect(() => calculateDtfTransferQuote({ productType: "gang_sheet", unit: "cm", width: 55.88, height: 100, quantity: 1 }, { ...DEFAULT_DTF_PRICING_RULE, currency_code: "TRY", meter_tiers: [] })).toThrow()
  })
})

import { selectRegionalRuleRecord } from "../regional-pricing"
it("hides dealer tariffs from guests and pending applications", () => {
  const retail = { ...DEFAULT_DTF_PRICING_RULE, is_active: true }
  const dealer = { ...retail, code: "private_dealer", gang_sheet_lengths_json: { audience: "dealer" } }
  expect(selectRegionalRuleRecord([dealer, retail], "USD", null)).toBe(retail)
  expect(selectRegionalRuleRecord([dealer, retail], "USD", { status: "pending", pricing_rule_code: "private_dealer" })).toBe(retail)
  expect(selectRegionalRuleRecord([dealer, retail], "USD", { status: "approved", pricing_rule_code: "private_dealer" })).toBe(dealer)
})

import { resolveDtfFixedPrice } from "../regional-pricing"
it("never relabels USD catalogue prices as TRY", () => {
  const spec = { base_price_cents: 2490, presets_json: {} }
  expect(resolveDtfFixedPrice(spec, "USD")).toBe(2490)
  expect(() => resolveDtfFixedPrice(spec, "TRY")).toThrow()
  expect(resolveDtfFixedPrice({ ...spec, presets_json: { regional_prices: { TRY: { base_price_cents: 120000 } } } }, "TRY")).toBe(120000)
})
