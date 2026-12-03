"use server"
import { sdk } from "@lib/config"
import { getAuthHeaders } from "./cookies"
type DtfPath = "/store/dtf/catalog" | "/store/dtf/quote" | "/store/dtf/designs" | "/store/dtf/gang-sheets"
type DtfActionResult<T> = { ok: true; data: T } | { ok: false; message: string }
export async function authenticatedDtfFetch<T>(path: DtfPath, options: { method: "GET" | "POST"; body?: Record<string, unknown>; query?: Record<string, string> }): Promise<DtfActionResult<T>> {
  if (!["/store/dtf/catalog", "/store/dtf/quote", "/store/dtf/designs", "/store/dtf/gang-sheets"].includes(path)) return { ok: false, message: "Unsupported DTF operation" }
  try {
    const data = await sdk.client.fetch<T>(path, { ...options, headers: await getAuthHeaders() })
    return { ok: true, data }
  } catch (error) {
    const failure = error as { status?: number; message?: string }
    return { ok: false, message: failure.status && failure.status < 500 && failure.message ? failure.message : "Unable to process the DTF request. Please retry." }
  }
}
