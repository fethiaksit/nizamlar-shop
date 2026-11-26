import { getTranslation } from "@lib/i18n/server"
import { listCategories } from "@lib/data/categories"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export default async function Footer({
  countryCode,
}: {
  countryCode?: string
} = {}) {
  const { t } = await getTranslation(countryCode)
  const isUs = (countryCode || "").toLowerCase() === "us"
  const categories = await listCategories({
    fields: "id,name,handle,parent_category_id",
  }).catch(() => [])
  if (isUs) {
    return (
      <footer className="brand-footer">
        <div className="content-container brand-footer-grid">
          <div>
            <LocalizedClientLink href="/" className="brand-footer-logo">
              NIZAMLAR DTF USA<span>{t("footerStudio")}</span>
            </LocalizedClientLink>
            <p>{t("footerDescription")}</p>
          </div>
          <div>
            <h3>{t("shopTransfers")}</h3>
            <LocalizedClientLink href="/dtf">
              {t("readyTransfers")}
            </LocalizedClientLink>
            <LocalizedClientLink href="/gang-sheet-builder">
              {t("gangSheetBuilder")}
            </LocalizedClientLink>
            <LocalizedClientLink href="/how-to-apply">
              {t("applyFilm")}
            </LocalizedClientLink>
            <LocalizedClientLink href="/faq">{t("faq")}</LocalizedClientLink>
          </div>
          <div>
            <h3>{t("usCustomerCare")}</h3>
            {[
              ["/order-tracking", t("trackOrder")],
              ["/shipping", t("usShipping")],
              ["/returns", t("returnReprint")],
              ["/contact", t("contactSupport")],
            ].map(([href, label]) => (
              <LocalizedClientLink key={href} href={href}>
                {label}
              </LocalizedClientLink>
            ))}
          </div>
          <div>
            <h3>{t("legal")}</h3>
            <LocalizedClientLink href="/terms">
              {t("termsOfSale")}
            </LocalizedClientLink>
            <LocalizedClientLink href="/privacy">
              {t("privacyPolicy")}
            </LocalizedClientLink>
            <LocalizedClientLink href="/account">
              {t("myAccount")}
            </LocalizedClientLink>
          </div>
        </div>
        <div className="content-container brand-footer-bottom">
          <span>© {new Date().getFullYear()} Nizamlar DTF Transfers (USD)</span>
          <span>{t("transferOnly")}</span>
        </div>
      </footer>
    )
  }
  return (
    <footer className="brand-footer">
      <div className="content-container brand-footer-grid">
        <div>
          <LocalizedClientLink href="/" className="brand-footer-logo">
            NİZAMLAR BASKI<span>{t("footerStudio")}</span>
          </LocalizedClientLink>
          <p>{t("footerTagline")}</p>
        </div>
        <div>
          <h3>{t("dtfPrint")}</h3>
          <LocalizedClientLink href="/gang-sheet-builder">{t("gangSheetBuilder")}</LocalizedClientLink>
          <LocalizedClientLink href="/dtf/upload">{t("dtfUpload")}</LocalizedClientLink>
          <LocalizedClientLink href="/dtf">{t("dtfReady")}</LocalizedClientLink>
          <LocalizedClientLink href="/dtf/wholesale">{t("dtfWholesale")}</LocalizedClientLink>
          <LocalizedClientLink href="/textiles">
            {t("dtfTextiles")}
          </LocalizedClientLink>
          {categories
            .filter((c) => !c.parent_category_id)
            .slice(0, 4)
            .map((c) => (
              <LocalizedClientLink key={c.id} href={`/categories/${c.handle}`}>
                {c.name}
              </LocalizedClientLink>
            ))}
        </div>
        <div>
          <h3>{t("customerCare")}</h3>
          {[
            ["/shipping", t("shipping")],
            ["/returns", t("returns")],
            ["/contact", t("contact")],
            ["/account", t("myAccount")],
          ].map(([href, label]) => (
            <LocalizedClientLink key={href} href={href}>
              {label}
            </LocalizedClientLink>
          ))}
        </div>
        <div>
          <h3>{t("legal")}</h3>
          <LocalizedClientLink href="/terms">
            {t("termsOfSale")}
          </LocalizedClientLink>
          <LocalizedClientLink href="/privacy">
            {t("privacyPolicy")}
          </LocalizedClientLink>
          <LocalizedClientLink href="/search">
            {t("searchProducts")}
          </LocalizedClientLink>
        </div>
      </div>
      <div className="content-container brand-footer-bottom">
        <span>© {new Date().getFullYear()} Nizamlar Baskı</span>
        <span>{t("footerTagline")}</span>
      </div>
    </footer>
  )
}
