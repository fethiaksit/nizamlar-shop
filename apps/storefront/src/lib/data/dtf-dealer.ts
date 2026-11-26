"use server"
import { sdk } from "@lib/config"
import { getAuthHeaders } from "./cookies"
export async function applyDtfDealer(input: { company_name: string; monthly_meters: number; note: string }) {
  try {
    await sdk.client.fetch("/store/dtf/dealer-application", { method: "POST", headers: await getAuthHeaders(), body: input })
    return { ok: true }
  } catch { return { ok: false } }
}
