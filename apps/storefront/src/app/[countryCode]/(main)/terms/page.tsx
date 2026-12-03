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
    title: `${t("termsOfSale")} | Nizamlar Baskı`,
    description: t("footerDtfDescription"),
  }
}

export default async function TermsPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { locale, t } = await getTranslation(countryCode)
  const isTr = locale === "tr"

  return (
    <PolicyPage title={t("termsOfSale")}>
      <div className="rounded-xl border border-brand-stone bg-brand-white p-6 space-y-4 text-sm leading-relaxed text-brand-anthracite">
        {isTr ? (
          <>
            <p>
              <strong>1. Kapsam ve Sipariş Onayı:</strong> Nizamlar Baskı
              üzerinden verilen tüm DTF transfer baskı filmi, gang sheet ve
              tekstil siparişleri ödeme onayının ardından üretim kuyruğuna
              alınır. Ürün fiyatları, metraj/ölçü birimleri ve kargo seçenekleri
              sipariş özetinde şeffaf biçimde gösterilir.
            </p>
            <p>
              <strong>2. DTF Transfer Kapsamı:</strong> DTF transfer, gang sheet
              ve hazır transfer kategorisindeki siparişler yalnızca baskıya
              hazır transfer filmini kapsar; aksi ürün sayfasında açıkça
              belirtilmedikçe tekstil ürünü dahil değildir.
            </p>
            <p>
              <strong>3. Baskı Dosyası ve Telif Sorumluluğu:</strong> Müşteri,
              yüklediği tasarım dosyalarının kullanım ve çoğaltma haklarına
              sahip olduğunu beyan eder. Baskı dosyaları, şeffaflık ve
              çözünürlük (DPI) kontrollerinden geçirilerek onaylanan haliyle
              üretilir.
            </p>
            <p>
              <strong>4. Teslimat ve İade:</strong> Kargo süreleri ve kusurlu
              üretim durumlarında yeniden baskı/iade süreçleri Teslimat ve İade
              Koşulları sayfalarımızda belirtilen esaslara göre yürütülür.
            </p>
          </>
        ) : (
          <>
            <p>
              <strong>1. Scope &amp; Order Confirmation:</strong> All DTF transfer
              film, gang sheet, and textile orders placed with Nizamlar Baskı
              enter production once payment is confirmed. Applicable pricing,
              dimensions, and shipping rates are displayed transparently prior to
              checkout.
            </p>
            <p>
              <strong>2. Transfer-Only Fulfillment:</strong> Orders placed under
              DTF transfers and gang sheets include Direct-to-Film transfer film
              only; garments are not included unless explicitly purchased from
              the Textiles catalog.
            </p>
            <p>
              <strong>3. Artwork &amp; Intellectual Property:</strong> Customers
              confirm they hold the rights to print uploaded designs. Submitted
              files are printed as supplied following automated size and DPI
              verification.
            </p>
            <p>
              <strong>4. Shipping &amp; Returns:</strong> Dispatch timelines,
              reprints for verified manufacturing defects, and eligible returns
              are governed by our published Shipping and Return policies.
            </p>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-4 text-sm font-semibold">
        <LocalizedClientLink href="/shipping" className="underline">
          {t("shipping")}
        </LocalizedClientLink>
        <LocalizedClientLink href="/returns" className="underline">
          {t("returns")}
        </LocalizedClientLink>
        <LocalizedClientLink href="/privacy" className="underline">
          {t("privacyPolicy")}
        </LocalizedClientLink>
      </div>
    </PolicyPage>
  )
}
