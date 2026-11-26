import { assertDtfReorderOwnership } from "../reorder"
it("requires the authenticated customer to own the order and selected print asset", () => {
  const order = { customer_id: "cus_owner", items: [{ id: "item_1", metadata: { design_asset_id: "asset_1", dtf_transfer: true } }] }
  expect(() => assertDtfReorderOwnership(order, "cus_owner", "item_1")).not.toThrow()
  expect(() => assertDtfReorderOwnership(order, "cus_other", "item_1")).toThrow()
  expect(() => assertDtfReorderOwnership(order, "cus_owner", "item_2")).toThrow()
})
