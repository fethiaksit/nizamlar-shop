import { buildStorefrontNavigation } from "@modules/dtf-first/managed-navigation"
import { listCategories } from "@lib/data/categories"
import { getSiteContent } from "@lib/data/site-content"
import { Suspense } from "react"
import { getTranslation } from "@lib/i18n/server"
import NavbarLanguage from "@modules/layout/components/language-select/navbar-language"
import Image from "next/image"

import { listRegions } from "@lib/data/regions"
import { StoreRegion } from "@medusajs/types"
import { ShoppingBag } from "@medusajs/icons"
import User from "@modules/common/icons/user"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CartButton from "@modules/layout/components/cart-button"
import Search from "@modules/layout/components/search"
import SideMenu from "@modules/layout/components/side-menu"
import DesktopNavMenu from "./desktop-menu"

export default async function Nav({
  countryCode,
}: {
  countryCode?: string
} = {}) {
  const { locale, t } = await getTranslation(countryCode)
  const [regions, content, categories] = await Promise.all([
    listRegions()
      .then((res: StoreRegion[]) => res)
      .catch(() => []),
    getSiteContent(),
    listCategories({
      fields: "id,name,handle,parent_category_id,+metadata",
    }).catch(() => []),
  ])

  const navigationModel = buildStorefrontNavigation({
    locale,
    countryCode,
    siteSettings: content.settings,
    categories,
  })

  return (
    <div className="sticky top-0 inset-x-0 z-[40]">
      <header className="relative h-[76px] mx-auto bg-[#222325] border-b border-[#B29460]/20 text-[#F3EFE7] transition-colors">
        <nav className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-x-3 w-full h-full">
          {/* 1. LEFT: Brand Logo */}
          <div className="flex items-center shrink-0 min-w-0">
            <LocalizedClientLink
              href="/"
              className="flex items-center gap-3 shrink-0 focus:outline-none group/logo"
              data-testid="nav-store-link"
              aria-label={`Nizamlar Baskı ${t("home")}`}
            >
              <Image
                src="/brand/logo-light.svg"
                alt="Nizamlar Baskı"
                width={190}
                height={38}
                className="h-7 sm:h-8 md:h-9 lg:h-10 w-auto object-contain transition-opacity group-hover/logo:opacity-90 shrink-0"
                priority
              />
            </LocalizedClientLink>
          </div>

          {/* 2. CENTER: Desktop Navigation */}
          <Suspense fallback={null}>
            <DesktopNavMenu items={navigationModel.headerItems} />
          </Suspense>

          {/* 3. RIGHT: Quick Gang Sheet CTA, Corporate Link, Language, Search, Account, Cart, Menu */}
          <div className="flex items-center gap-x-1.5 sm:gap-x-2.5 h-full justify-end flex-none shrink-0 min-w-0">
            <LocalizedClientLink
              href="/gang-sheet-builder"
              data-testid="nav-gang-sheet-link"
              className="hidden md:inline-flex items-center rounded-full border border-[#B29460]/45 bg-[#B29460]/15 px-3 py-1.5 text-[11px] font-bold text-[#B29460] hover:bg-[#B29460] hover:text-[#222325] transition-colors whitespace-nowrap shrink-0"
            >
              {t("gangSheetBuilder")}
            </LocalizedClientLink>

            <div className="hidden 2xl:flex items-center shrink-0">
              <a
                href={navigationModel.corporateLink.href}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-[#F3EFE7]/70 hover:text-[#B29460] transition-colors py-1.5 px-2.5 rounded hover:bg-white/5 whitespace-nowrap"
              >
                {navigationModel.corporateLink.title} ↗
              </a>
            </div>

            <div className="hidden md:block h-4 w-[1px] bg-[#B29460]/20 shrink-0" />

            <NavbarLanguage />
            <Search />

            {/* Account (Desktop/Tablet) */}
            <LocalizedClientLink
              className="hidden sm:flex relative w-10 h-10 items-center justify-center shrink-0 text-[#F3EFE7]/80 hover:text-[#B29460] transition-colors rounded-full hover:bg-white/5 focus:outline-none"
              href="/account"
              data-testid="nav-account-link"
              aria-label={t("myAccount")}
              title={t("myAccount")}
            >
              <User size="20" color="currentColor" />
            </LocalizedClientLink>

            {/* Cart Button / Dropdown */}
            <Suspense
              fallback={
                <LocalizedClientLink
                  className="relative w-10 h-10 flex items-center justify-center shrink-0 text-[#F3EFE7]/80 hover:text-[#B29460] transition-colors rounded-full hover:bg-white/5 focus:outline-none"
                  href="/cart"
                  data-testid="nav-cart-link"
                  aria-label={`${t("cart")} (0)`}
                >
                  <ShoppingBag className="w-5 h-5 text-current shrink-0" />
                  <span className="sr-only">{t("cart")} (0)</span>
                </LocalizedClientLink>
              }
            >
              <CartButton />
            </Suspense>

            {/* Side Menu */}
            <div className="flex items-center h-full shrink-0">
              <Suspense fallback={null}>
                <SideMenu
                  regions={regions}
                  countryCode={countryCode}
                  navigationModel={navigationModel}
                />
              </Suspense>
            </div>
          </div>
        </nav>
      </header>
    </div>
  )
}
