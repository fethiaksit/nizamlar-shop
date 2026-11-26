"use server"
import { sdk } from "@lib/config"
import { getAuthHeaders } from "./cookies"
import type { DtfVerifiedQuote } from "./dtf"
export async function repriceDtfOrder(input: { orderId: string; itemId: string; quantity: number; countryCode: string }) {
  return sdk.client.fetch<{ designAssetId: string; quote: DtfVerifiedQuote; quoteSignature: string; variantId: string }>("/store/dtf/reorder", { method: "POST", headers: await getAuthHeaders(), body: input })
}
