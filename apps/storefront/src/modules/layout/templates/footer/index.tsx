import { getTranslation } from "@lib/i18n/server"
import { listCategories } from "@lib/data/categories"
import { getSiteContent } from "@lib/data/site-content"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { buildStorefrontNavigation } from "@modules/dtf-first/managed-navigation"
import FooterColumnsClient from "./footer-columns-client"

export default async function Footer({
  countryCode,
}: {
  countryCode?: string
} = {}) {
  const { locale } = await getTranslation(countryCode)
  const [categories, siteContent] = await Promise.all([
    listCategories({
      fields: "id,name,handle,parent_category_id,+metadata",
    }).catch(() => []),
    getSiteContent(),
  ])

  const navigationModel = buildStorefrontNavigation({
    locale,
    countryCode,
    siteSettings: siteContent.settings,
    categories,
  })

  return (
    <footer className="brand-footer" data-testid="brand-footer">
      <div className="content-container brand-footer-grid">
        <div className="brand-footer-brand">
          <LocalizedClientLink
            href="/"
            className="brand-footer-logo"
            data-testid="footer-brand-logo"
          >
            {navigationModel.footerBrand.name}
            <span>{navigationModel.footerBrand.subtitle}</span>
          </LocalizedClientLink>
          <p>{navigationModel.footerBrand.description}</p>
        </div>

        <FooterColumnsClient columns={navigationModel.footerColumns} />
      </div>

      <div className="content-container brand-footer-bottom">
        <span>{navigationModel.footerBrand.bottomCopyright}</span>
        <span>{navigationModel.footerBrand.bottomNote}</span>
      </div>
    </footer>
  )
}
