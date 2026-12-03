"use client"
import { useState } from "react"
import { useTranslation } from "@lib/i18n/client"
import { applyDtfDealer } from "@lib/data/dtf-dealer"
export default function DealerForm() {
  const { locale } = useTranslation()
  const tr = locale === "tr"
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  return <form className="mt-10 max-w-xl space-y-4" onSubmit={async (event) => {
    event.preventDefault(); setBusy(true)
    const data = new FormData(event.currentTarget)
    const result = await applyDtfDealer({ company_name: String(data.get("company_name")), monthly_meters: Number(data.get("monthly_meters")), note: String(data.get("note")) })
    setMessage(result.ok ? (tr ? "Başvurunuz alındı. Bayi fiyatları yalnızca yönetici onayından sonra etkinleşir." : "Application received. Dealer pricing requires administrator approval.") : (tr ? "Başvuru gönderilemedi. Hesabınıza giriş yapıp tekrar deneyin." : "Could not submit. Sign in to your account and retry.")); setBusy(false)
  }}>
    <h2 className="text-xl font-bold">{tr ? "Bayi başvurusu ve teklif talebi" : "Dealer application & quote request"}</h2>
    <label className="block text-sm">{tr ? "Firma / marka adı" : "Company / brand"}<input name="company_name" required minLength={2} maxLength={200} disabled={busy} className="block border rounded p-3 w-full mt-2" /></label>
    <label className="block text-sm">{tr ? "Tahmini aylık metraj (metre)" : "Estimated monthly volume (meters)"}<input name="monthly_meters" type="number" min={0} max={100000} required disabled={busy} className="block border rounded p-3 w-full mt-2" /></label>
    <label className="block text-sm">{tr ? "Talebiniz" : "Your request"}<textarea name="note" maxLength={2000} disabled={busy} rows={4} className="block border rounded p-3 w-full mt-2" /></label>
    <button disabled={busy} className="bg-[#222325] text-[#FAF9F6] rounded px-6 py-3 font-bold disabled:opacity-40">{tr ? "Başvuruyu Gönder" : "Submit Application"}</button>
    {message && <p role="status" className="text-sm">{message}</p>}
  </form>
}
