import { model } from "@medusajs/framework/utils"
const DtfDealerApplication = model.define("dtf_dealer_application", {
  id: model.id().primaryKey(),
  customer_id: model.text().unique(),
  status: model.enum(["pending", "approved", "rejected"]).default("pending"),
  company_name: model.text(),
  monthly_meters: model.float(),
  note: model.text(),
  pricing_rule_code: model.text().nullable(),
})
export default DtfDealerApplication
