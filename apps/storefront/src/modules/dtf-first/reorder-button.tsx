"use client"
import { useState } from "react"
import { useParams } from "next/navigation"
import { useTranslation } from "@lib/i18n/client"
import { repriceDtfOrder } from "@lib/data/dtf-reorder"
import { addDtfTransferToCart } from "@lib/data/cart"
import { notifyCartUpdated } from "@lib/util/cart-events"
export default function ReorderDtfButton({ orderId, itemId, quantity }: { orderId: string; itemId: string; quantity: number }) {
  const { locale, t } = useTranslation()
  const countryCode = String(useParams().countryCode || "tr")
  const [offer, setOffer] = useState<Awaited<ReturnType<typeof repriceDtfOrder>> | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  return <div className="mt-2 text-xs"><button disabled={busy} className="font-bold underline disabled:opacity-40" onClick={async () => {
    setBusy(true); setMessage("")
    try {
      if (!offer) { setOffer(await repriceDtfOrder({ orderId, itemId, quantity, countryCode })); return }
      await addDtfTransferToCart({ countryCode, variantId: offer.variantId, productType: offer.quote.productType, unit: "in", width: offer.quote.dimensions.widthIn, height: offer.quote.dimensions.heightIn, quantity: offer.quote.quantity, designAssetId: offer.designAssetId, quoteSignature: offer.quoteSignature })
      notifyCartUpdated(); setMessage(locale === "tr" ? "Sepete eklendi." : "Added to cart."); setOffer(null)
    } catch { setMessage(locale === "tr" ? "Tasarım güncel kurallarla fiyatlandırılamadı. Destek için bize ulaşın." : "Could not reprice this design under current rules. Please contact support."); setOffer(null) }
    finally { setBusy(false) }
  }}>{busy ? t("loading") : offer ? `${t("addToCart")} · ${offer.quote.subtotalFormatted}` : locale === "tr" ? "DTF tasarımını tekrar fiyatlandır" : "Reprice DTF design"}</button>{message && <p role="status" className="mt-2">{message}</p>}</div>
}
