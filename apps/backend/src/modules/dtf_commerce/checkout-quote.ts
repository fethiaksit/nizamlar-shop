import { MedusaError } from "@medusajs/framework/utils"
import { verifyDtfQuoteSignature, type DtfVerifiedQuote } from "./pricing"
export function assertDtfCheckoutQuote(input: { quote: DtfVerifiedQuote; signature: string; designAssetId?: string; currency: string; unitPrice: number; quantity: number }) {
  const { quote } = input
  if (((quote.productType === "custom_dtf" || quote.productType === "gang_sheet") && !input.designAssetId) || !quote.minimumOrderMet || input.currency.toUpperCase() !== quote.currencyCode || input.quantity !== quote.quantity || Math.round(input.unitPrice * 100) !== quote.discountedUnitCents || !verifyDtfQuoteSignature(quote, input.signature, input.designAssetId)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "DTF quote has changed or cannot be verified. Please review and add the design again.")
  }
}
