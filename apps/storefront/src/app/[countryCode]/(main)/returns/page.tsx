import { Metadata } from "next"

import { getStorePolicies } from "@lib/data/store-policies"
import { getTranslation } from "@lib/i18n/server"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { PoliciesUnavailable, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-dynamic"

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const { t } = await getTranslation(countryCode)
  return {
    title: `${t("returns")} | Nizamlar Baskı`,
    description: t("returnReprint"),
  }
}

export default async function ReturnsPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { locale, t } = await getTranslation(countryCode)
  const isUs = countryCode.toLowerCase() === "us"
  const isTr = locale === "tr" && !isUs
  const { current } = await getStorePolicies(countryCode)

  return (
    <PolicyPage
      title={
        isUs
          ? "US DTF Return & Reprint Policy"
          : isTr
            ? "İade ve Yeniden Baskı Koşulları"
            : t("returns")
      }
    >
      {isUs && (
        <div
          data-testid="us-return-policy-disclosure"
          className="mb-2 rounded-xl border border-brand-gold/60 bg-brand-cream-light p-5 text-sm text-brand-anthracite space-y-2"
        >
          <p>
            <strong>Ready-to-Press Stock Transfers &amp; Bundles:</strong> Eligible
            for return within 14 days of delivery in original, unpressed,
            uncut condition.
          </p>
          <p>
            <strong>Custom DTF Transfers &amp; 22&quot; Gang Sheets:</strong>{" "}
            Manufactured to your custom artwork and dimensions; non-returnable
            for buyer&apos;s remorse or customer-approved low-DPI files. If your
            transfer film arrives damaged in transit or exhibits a verified
            printing/adhesive defect, contact us within 7 days of delivery with
            photos for an expedited free reprint or full USD refund.
          </p>
        </div>
      )}

      {isTr && (
        <div className="rounded-xl border border-brand-gold/60 bg-brand-white p-6 text-sm text-brand-anthracite space-y-3">
          <p>
            <strong>Hazır DTF Transferler ve Baskısız Tekstil Ürünleri:</strong>{" "}
            Teslimat tarihinden itibaren 14 gün içerisinde, kullanılmamış,
            preslenmemiş, kesilmemiş ve orijinal ambalajı bozulmamış olması
            koşuluyla iade edilebilir.
          </p>
          <p>
            <strong>
              Kişiye Özel Gang Sheet, Metrelik DTF ve Özel Baskılı Ürünler:
            </strong>{" "}
            Müşterinin yüklediği görsel ve ölçülere göre özel üretilen ürünler
            cayma hakkı kapsamında keyfi iadeye tabi değildir. Ancak kargo
            hasarı veya üretim kaynaklı baskı/tutkal kusuru tespit edilmesi
            halinde teslimattan itibaren 7 gün içinde fotoğraflı bildirimle
            ücretsiz yeniden baskı veya ücret iadesi sağlanır.
          </p>
        </div>
      )}

      {current ? (
        <div className="rounded-xl border border-brand-stone bg-brand-cream-light p-5 text-sm space-y-2">
          <p>
            {isTr
              ? `Standart ürünlerde teslimattan itibaren ${current.returnWindowDays} gün içinde iade talebi oluşturabilirsiniz.`
              : `You can return eligible items within ${current.returnWindowDays} days of delivery. Items are returned by mail.`}
          </p>
          <p>
            {current.freeReturns
              ? isTr
                ? "İade kargo ücreti mağazamız tarafından karşılanır."
                : "Return shipping is free."
              : isTr
                ? "Üretim kusuru dışındaki iadelerde kargo ücreti göndericiye aittir."
                : "Return shipping costs are paid by the customer."}
          </p>
        </div>
      ) : (
        <PoliciesUnavailable locale={locale} />
      )}

      <div>
        <LocalizedClientLink
          href="/contact"
          className="inline-flex items-center gap-2 rounded-md bg-[#222325] text-[#FAF9F6] px-5 py-2.5 text-xs font-bold"
        >
          <span>{t("contact")}</span>
          <span aria-hidden="true">→</span>
        </LocalizedClientLink>
      </div>
    </PolicyPage>
  )
}
