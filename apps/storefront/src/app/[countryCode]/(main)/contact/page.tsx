import { Metadata } from "next"

import { getSiteContent } from "@lib/data/site-content"
import { getTranslation } from "@lib/i18n/server"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-dynamic"

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const { t } = await getTranslation(countryCode)
  return {
    title: `${t("contact")} | Nizamlar Baskı`,
    description: t("footerDtfDescription"),
  }
}

export default async function ContactPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { locale, t } = await getTranslation(countryCode)
  const isTr = locale === "tr"
  const siteContent = await getSiteContent()
  const settings = siteContent.settings || {}

  const email =
    typeof settings.contact_email === "string" && settings.contact_email.trim()
      ? settings.contact_email.trim()
      : "info@nizamlarbaski.com"
  const phone =
    typeof settings.contact_phone === "string" && settings.contact_phone.trim()
      ? settings.contact_phone.trim()
      : "+90 (212) 555 01 23"
  const whatsapp =
    typeof settings.whatsapp_number === "string" &&
    settings.whatsapp_number.trim()
      ? settings.whatsapp_number.trim()
      : "+90 (532) 555 01 23"
  const address =
    typeof settings.address === "string" && settings.address.trim()
      ? settings.address.trim()
      : "Tekstil İhtisas Organize Sanayi Bölgesi, İstanbul / Türkiye"

  return (
    <PolicyPage title={t("contact")}>
      <p className="text-[#49372E] leading-relaxed">
        {isTr
          ? "DTF transfer siparişleriniz, gang sheet baskı dosyası kontrolleriniz, kurumsal tekstil üretimi ve kargo süreçleriniz için Nizamlar Baskı üretim ve müşteri destek ekibimize doğrudan ulaşabilirsiniz."
          : "Reach Nizamlar Baskı production and customer care directly for DTF transfer orders, gang sheet artwork checks, wholesale inquiries, and shipping support."}
      </p>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-brand-stone bg-brand-white p-5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#B29460]">
            {t("email")}
          </span>
          <a
            href={`mailto:${email}`}
            className="block mt-1.5 font-bold text-[#222325] hover:text-[#49372E]"
          >
            {email}
          </a>
        </div>

        <div className="rounded-xl border border-brand-stone bg-brand-white p-5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#B29460]">
            {t("phone")} / WhatsApp
          </span>
          <p className="mt-1.5 font-bold text-[#222325]">{phone}</p>
          <p className="text-xs text-[#49372E] mt-1">WhatsApp: {whatsapp}</p>
        </div>

        <div className="sm:col-span-2 rounded-xl border border-brand-stone bg-brand-white p-5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#B29460]">
            {isTr ? "Üretim Stüdyosu & Merkez" : "Production Studio & Headquarters"}
          </span>
          <p className="mt-1.5 font-medium text-[#222325]">{address}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <LocalizedClientLink
          href="/order-tracking"
          className="rounded-md bg-[#222325] text-[#FAF9F6] px-5 py-2.5 text-xs font-bold"
        >
          {t("trackOrder")} →
        </LocalizedClientLink>
        <LocalizedClientLink
          href="/dtf/wholesale"
          className="rounded-md border border-[#49372E] px-5 py-2.5 text-xs font-bold text-[#222325]"
        >
          {t("dtfWholesale")}
        </LocalizedClientLink>
        <LocalizedClientLink
          href="/how-to-apply"
          className="rounded-md border border-[#B29460] px-5 py-2.5 text-xs font-bold text-[#222325]"
        >
          {t("howToApply")}
        </LocalizedClientLink>
      </div>
    </PolicyPage>
  )
}
