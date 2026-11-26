import { isCapturedDtfOrder } from "../medusa-production"
it("only accepts fully captured, non-refunded and non-cancelled Medusa orders", () => {
  const input = { status: "pending", total: 1000, collections: [{ status: "completed", captured_amount: 1000, refunded_amount: 0 }] }
  expect(isCapturedDtfOrder(input)).toBe(true)
  expect(isCapturedDtfOrder({ ...input, status: "canceled" })).toBe(false)
  expect(isCapturedDtfOrder({ ...input, collections: [{ status: "authorized", captured_amount: 0, refunded_amount: 0 }] })).toBe(false)
  expect(isCapturedDtfOrder({ ...input, collections: [{ status: "completed", captured_amount: 1000, refunded_amount: 100 }] })).toBe(false)
})
