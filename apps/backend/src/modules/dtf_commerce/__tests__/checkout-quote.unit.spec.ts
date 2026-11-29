import { calculateDtfTransferQuote, signDtfQuote } from "../pricing"
import { assertDtfCheckoutQuote } from "../checkout-quote"
it("revalidates signed currency, amount, quantity and bound design before checkout", () => {
  const quote = calculateDtfTransferQuote({ productType: "custom_dtf", unit: "in", width: 10, height: 12, quantity: 5 })
  const signature = signDtfQuote(quote, "asset_1")
  const check = (options = {}) => assertDtfCheckoutQuote({ quote, signature, designAssetId: "asset_1", currency: "USD", unitPrice: quote.discountedUnitCents / 100, quantity: 5, ...options })
  expect(() => check()).not.toThrow()
  expect(() => check({ currency: "TRY" })).toThrow()
  expect(() => check({ quantity: 6 })).toThrow()
  expect(() => check({ unitPrice: 0.01 })).toThrow()
  expect(() => check({ designAssetId: "asset_2" })).toThrow()
  expect(() => check({ signature: signDtfQuote(quote) })).toThrow()
  expect(() => check({ designAssetId: undefined, signature: signDtfQuote(quote) })).toThrow()
})
