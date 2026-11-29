"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslation } from "@lib/i18n/client"
import { fetchDtfCatalog, requestServerDtfQuote, saveDtfDesignAsset, type DtfPricingRule, type DtfVerifiedQuote } from "@lib/data/dtf"
import { addDtfTransferToCart } from "@lib/data/cart"
import { notifyCartUpdated } from "@lib/util/cart-events"

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("File read failed"))
    reader.readAsDataURL(file)
  })
}

export default function ReadyFileOrder({ countryCode, carrierVariantId, customSize = false }: { countryCode: string; carrierVariantId?: string; customSize?: boolean }) {
  const { locale, t } = useTranslation()
  const tr = locale === "tr"
  const say = (turkish: string, english: string) => tr ? turkish : english
  const [rule, setRule] = useState<DtfPricingRule | null>(null)
  const [source, setSource] = useState<{ name: string; mime: string; data: string; png: string; w: number; h: number } | null>(null)
  const [printWidth, setPrintWidth] = useState(countryCode === "tr" ? 25.4 : 10)
  const [length, setLength] = useState(countryCode === "tr" ? 100 : 24)
  const [quantity, setQuantity] = useState(1)
  const [quote, setQuote] = useState<DtfVerifiedQuote | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [approved, setApproved] = useState(false)
  const [progress, setProgress] = useState(0)
  const generation = useRef(0)
  const factor = countryCode === "tr" ? 2.54 : 1
  const lengthIn = length / factor
  const widthIn = customSize ? printWidth / factor : rule?.gang_sheet_width_in || 22
  const productType = customSize ? "custom_dtf" : "gang_sheet"
  const dpi = source && rule ? Math.floor(Math.min(source.w / widthIn, source.h / lengthIn)) : 0
  const shapeError = source && rule ? Math.abs(source.w / source.h - widthIn / lengthIn) / (source.w / source.h) > 0.02 : false

  useEffect(() => { let active = true; fetchDtfCatalog(countryCode).then((c) => { if (active) setRule(c?.pricingRule || null) }); return () => { active = false } }, [countryCode])
  useEffect(() => {
    let active = true
    setQuote(null)
    if (rule && source && length > 0 && quantity > 0) requestServerDtfQuote({ countryCode, productType, unit: "in", width: widthIn, height: lengthIn, quantity }).then((r) => { if (active) setQuote(r.quote) }).catch(() => { if (active) setQuote(null) })
    return () => { active = false }
  }, [countryCode, rule, source, length, lengthIn, quantity, widthIn, productType])

  async function upload(file?: File) {
    const current = ++generation.current
    setSource(null); setMessage(""); setApproved(false); setProgress(0)
    if (!file) return
    if (!["image/png", "image/webp", "image/jpeg", "image/svg+xml"].includes(file.type)) { setMessage(say("PDF desteklenmez. PNG, WebP, JPG veya güvenli SVG yükleyin.", "PDF is not supported. Upload PNG, WebP, JPG or safe SVG.")); return }
    if (file.size > 25 * 1024 * 1024) { setMessage(say("Dosya en fazla 25 MB olmalıdır.", "Maximum file size is 25 MB.")); return }
    setBusy(true)
    try {
      if (file.type === "image/svg+xml") {
        const svg = await file.text()
        if (/<!DOCTYPE|<!ENTITY|<script|<foreignObject|\bon\w+\s*=|(?:href|src)\s*=\s*["'](?!#)|url\s*\(|@import/i.test(svg)) throw new Error(say("SVG dış kaynak veya güvensiz içerik barındırıyor.", "SVG contains unsafe content or external resources."))
      }
      const data = await readFile(file)
      setProgress(35)
      const img = new Image()
      await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error(say("Görsel okunamadı. Tekrar deneyin.", "Could not decode image. Please retry."))); img.src = data })
      const w = img.naturalWidth, h = img.naturalHeight
      if (!w || !h || w > 16384 || h > 16384 || w * h > 40000000) throw new Error(say("Görsel güvenli tarayıcı boyutunu aşıyor. Bölünmüş dosya için destek alın.", "Image exceeds safe browser limits. Contact us for split-file production."))
      const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h
      const ctx = canvas.getContext("2d")
      if (!ctx) throw new Error(say("Önizleme oluşturulamadı.", "Preview unavailable."))
      ctx.drawImage(img, 0, 0)
      const png = canvas.toDataURL("image/png")
      if (current !== generation.current) return
      setSource({ name: file.name, mime: file.type, data, png, w, h })
      if (rule) setLength(Number((widthIn * h / w * factor).toFixed(3)))
      setProgress(100)
    } catch (e) { if (current === generation.current) setMessage(e instanceof Error ? e.message : t("searchFailed")) }
    finally { if (current === generation.current) setBusy(false) }
  }

  async function submit() {
    if (!source || !rule || !quote || shapeError || !carrierVariantId || busy) return
    setBusy(true); setMessage("")
    try {
      const saved = await saveDtfDesignAsset({ countryCode, productType, unit: "in", width: widthIn, height: lengthIn, quantity, originalFileName: source.name, originalFileMimeType: source.mime, originalFileBase64: source.data, productionPrintPngBase64: source.png, allowLowDpi: approved, layoutState: { order_mode: "ready_file", source_width: source.w, source_height: source.h } })
      await addDtfTransferToCart({ countryCode, variantId: carrierVariantId, productType, unit: "in", width: widthIn, height: lengthIn, quantity, designAssetId: saved.designAsset.id, quoteSignature: saved.quoteSignature })
      notifyCartUpdated(); setMessage(say("Baskı dosyanız siparişe bağlandı ve sepete eklendi.", "Print file linked and added to your cart."))
    } catch { setMessage(say("Sipariş oluşturulamadı. Fiyat veya dosya kontrolünü tamamlayıp tekrar deneyin.", "Could not create order. Review your file and pricing, then retry.")) }
    finally { setBusy(false) }
  }

  return <section data-testid="dtf-ready-file-order" className="content-container py-10 text-[#222325]">
    <h1 className="text-3xl font-bold">{t(customSize ? "dtfCustom" : "dtfUpload")}</h1><p className="mt-3 text-sm text-[#49372E]">{t("transferOnly")}</p>
    <div className="grid lg:grid-cols-2 gap-8 mt-8">
      <div className="min-w-0"><label className="block border-2 border-dashed border-[#B29460] rounded-lg p-8 cursor-pointer"><span className="font-bold">{t("dtfStep1")}</span><span className="block text-sm mt-2">PNG / WebP / JPG / SVG · 25 MB · PDF {say("desteklenmez", "not supported")}</span><input data-testid="dtf-upload-input" className="block max-w-full mt-4 text-sm" type="file" disabled={busy} accept="image/png,image/webp,image/jpeg,image/svg+xml" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = "" }} /></label>
        {progress > 0 && <progress aria-label={say("Dosya işleme", "File processing")} max={100} value={progress} className="w-full mt-3" />}
        {source && <div className="mt-5 rounded border border-[#B29460]/30 p-4" style={{ backgroundImage: "repeating-conic-gradient(#eee 0% 25%, #fff 0% 50%)", backgroundSize: "16px 16px" }}>{/* Source dimensions are retained; this is only a screen preview. */}<img src={source.png} alt={source.name} className="max-h-96 max-w-full mx-auto object-contain" /></div>}
      </div>
      <div className="space-y-5">
        {!rule && <p className="p-4 border border-[#B29460] rounded">{t("dtfPricePending")}</p>}
        {customSize && <label className="block text-sm font-semibold">{say("Baskı genişliği (cm)", countryCode === "tr" ? "Print width (cm)" : "Print width (in)")}<input data-testid="dtf-custom-width" type="number" min="0.1" step="0.1" value={printWidth} disabled={busy} onChange={(e) => { const value = Number(e.target.value); setPrintWidth(value); setQuote(null); setApproved(false); if (source) setLength(Number((value * source.h / source.w).toFixed(3))) }} className="block w-full mt-2 p-3 border rounded" /></label>}
        <p className="text-sm">{say("Film genişliği", "Film width")}: {rule ? `${(rule.gang_sheet_width_in * factor).toFixed(2)} ${countryCode === "tr" ? "cm" : "in"}` : "—"}</p>
        <label className="block text-sm font-semibold">{say("Baskı uzunluğu (cm)", countryCode === "tr" ? "Print length (cm)" : "Print length (in)")}<input type="number" min="0.1" step="0.1" value={length} disabled={busy} onChange={(e) => { setQuote(null); setLength(Number(e.target.value)); setApproved(false) }} className="block w-full mt-2 p-3 border rounded" /></label>
        <label className="block text-sm font-semibold">{t("quantity")}<input type="number" min="1" max="10000" value={quantity} disabled={busy} onChange={(e) => { setQuote(null); setQuantity(Number(e.target.value)) }} className="block w-full mt-2 p-3 border rounded" /></label>
        {source && <p className="text-sm">{source.w} × {source.h} px · {dpi} DPI {say("(seçilen ölçüde)", "at selected size")}. {say("Arka plan dosyadaki haliyle basılır; otomatik temizlenmez.", "Background is printed as supplied; it is not automatically removed.")}</p>}
        {shapeError && <p className="text-sm text-red-700">{say("En-boy oranı seçilen film ölçüsüyle eşleşmiyor. Dosya oranını koruyan uzunluğu seçin.", "Aspect ratio does not match the film size. Choose a length that preserves the file proportions.")}</p>}
        {source && rule && dpi < rule.min_acceptable_dpi && <label className="block text-sm text-red-700"><input type="checkbox" checked={approved} disabled={busy} onChange={(e) => setApproved(e.target.checked)} /> {say("Düşük çözünürlükte kalite kaybını kabul ediyorum.", "I accept the quality loss caused by low source resolution.")}</label>}
        <p className="text-2xl font-bold">{quote?.subtotalFormatted || "—"}</p>
        {quote && !quote.minimumOrderMet && <p className="text-sm text-red-700">{say("Minimum sipariş tutarı için metraj veya adedi artırın.", "Increase length or quantity to meet the minimum order amount.")}</p>}
        <button data-testid="dtf-upload-cart" disabled={busy || !source || !rule || !quote || !quote.minimumOrderMet || shapeError || !carrierVariantId || (dpi < (rule?.min_acceptable_dpi || 150) && !approved)} onClick={() => void submit()} className="w-full rounded bg-[#222325] text-[#FAF9F6] px-5 py-4 font-bold disabled:opacity-40">{busy ? t("loading") : t("addToCart")}</button>
        <p className="text-xs text-[#49372E]">{say("Üretim ve gönderim süresi dosya incelemesinden sonra doğrulanır.", "Production and shipping times are confirmed following artwork review.")}</p>
      </div>
    </div>
    {message && <p role="alert" className="mt-5 border border-[#B29460] p-4 rounded text-sm">{message}</p>}
  </section>
}
