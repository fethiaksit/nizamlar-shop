import { Metadata } from "next"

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
    title: `${t("privacyPolicy")} | Nizamlar Baskı`,
    description: t("footerDtfDescription"),
  }
}

export default async function PrivacyPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { locale, t } = await getTranslation(countryCode)
  const isTr = locale === "tr"

  return (
    <PolicyPage title={t("privacyPolicy")}>
      <div className="rounded-xl border border-brand-stone bg-brand-white p-6 space-y-4 text-sm leading-relaxed text-brand-anthracite">
        {isTr ? (
          <>
            <p>
              <strong>1. İşlenen Kişisel Veriler:</strong> Nizamlar Baskı,
              siparişlerinizi üretmek, faturalandırmak ve teslim etmek amacıyla
              ad-soyad, iletişim bilgileri, teslimat adresi ve sipariş kapsamında
              yüklediğiniz baskı dosyalarını güvenli olarak işler.
            </p>
            <p>
              <strong>2. Tasarım Dosyalarının Gizliliği:</strong> Gang Sheet
              oluşturucu, hazır dosya yükleme ekranı veya 3D tasarım stüdyosuna
              yüklediğiniz görseller yalnızca siparişinizin üretimi ve yeniden
              sipariş kolaylığı için saklanır; üçüncü kişilerle paylaşılmaz veya
              izniniz olmadan vitrinde yayınlanmaz.
            </p>
            <p>
              <strong>3. Ödeme Güvenliği ve Çerezler:</strong> Kart bilgileriniz
              doğrudan lisanslı ödeme kuruluşları üzerinden şifreli olarak
              işlenir ve sistemlerimizde tutulmaz. Oturum, dil tercihi ve sepet
              sürekliliği için zorunlu çerezler kullanılır.
            </p>
          </>
        ) : (
          <>
            <p>
              <strong>1. Information We Collect:</strong> Nizamlar Baskı
              processes your contact details, shipping and billing addresses,
              and order history strictly to manufacture, fulfill, and support
              your orders.
            </p>
            <p>
              <strong>2. Uploaded Artwork Confidentiality:</strong> Print files
              uploaded to the Gang Sheet Builder, Ready File Upload, or 3D
              Design Studio are used exclusively for manufacturing your order
              and enabling authorized reorders. Customer artwork is never resold
              or published without permission.
            </p>
            <p>
              <strong>3. Payment Security &amp; Cookies:</strong> Payment card
              details are processed directly by PCI-compliant payment providers
              and are never stored on our servers. Essential cookies maintain
              your cart, region, and language preferences.
            </p>
          </>
        )}
      </div>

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
