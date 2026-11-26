import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { syncMedusaDtfProductionWorkflow } from "../workflows/dtf/sync-medusa-dtf-production"
export default async function dtfMedusaPaymentHandler({ event, container }: SubscriberArgs<{ id: string }>) {
  if (event.name === "order.placed") {
    await syncMedusaDtfProductionWorkflow(container).run({ input: { orderId: event.data.id } })
    return
  }
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [payment] } = await query.graph({ entity: "payment", fields: ["payment_collection_id"], filters: { id: event.data.id } })
  if (!payment) return
  const { data: links } = await query.graph({ entity: "order_payment_collection", fields: ["order_id"], filters: { payment_collection_id: payment.payment_collection_id } })
  for (const link of links) await syncMedusaDtfProductionWorkflow(container).run({ input: { orderId: link.order_id } })
}
export const config: SubscriberConfig = { event: ["order.placed", "payment.captured"] }
