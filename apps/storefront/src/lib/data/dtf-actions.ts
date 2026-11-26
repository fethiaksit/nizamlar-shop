"use server"
import { sdk } from "@lib/config"
import { getAuthHeaders } from "./cookies"
type DtfPath = "/store/dtf/catalog" | "/store/dtf/quote" | "/store/dtf/designs" | "/store/dtf/gang-sheets"
export async function authenticatedDtfFetch<T>(path: DtfPath, options: { method: "GET" | "POST"; body?: Record<string, unknown>; query?: Record<string, string> }): Promise<T> {
  if (!["/store/dtf/catalog", "/store/dtf/quote", "/store/dtf/designs", "/store/dtf/gang-sheets"].includes(path)) throw new Error("Unsupported DTF operation")
  return sdk.client.fetch<T>(path, { ...options, headers: await getAuthHeaders() })
}
