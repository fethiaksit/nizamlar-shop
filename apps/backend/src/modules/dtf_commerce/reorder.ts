import { MedusaError } from "@medusajs/framework/utils"
export function assertDtfReorderOwnership(order: { customer_id?: string | null; items?: ({ id: string; metadata?: Record<string, unknown> | null } | null)[] | null } | undefined, customerId: string, itemId: string) {
  const item = order?.items?.find((line) => line?.id === itemId)
  if (!customerId || order?.customer_id !== customerId || item?.metadata?.dtf_transfer !== true || typeof item.metadata.design_asset_id !== "string") {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This order design is not available for your account")
  }
  return item.metadata.design_asset_id
}
