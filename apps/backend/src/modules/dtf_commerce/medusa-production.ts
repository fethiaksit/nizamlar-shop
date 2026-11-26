export function isCapturedDtfOrder(input: { status: string; total: number; collections: { status: string; captured_amount: number; refunded_amount: number }[] }): boolean {
  return input.status !== "canceled" && Number.isFinite(input.total) && input.total > 0 && input.collections.length > 0 && input.collections.every((p) => p.status === "completed") && input.collections.reduce((sum, p) => sum + Number(p.captured_amount) - Number(p.refunded_amount), 0) + 0.0001 >= input.total
}
