import { managedDtfNavigation } from "@modules/dtf-first/managed-navigation"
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

export default async function Nav({
  countryCode,
}: {
  countryCode?: string
} = {}) {
  const { t } = await getTranslation(countryCode)
  const [regions, content] = await Promise.all([listRegions().then((regions: StoreRegion[]) => regions), getSiteContent()])
  const dtfNavigation = managedDtfNavigation(content.settings?.navigation_items)

  return (
    <div className="sticky top-0 inset-x-0 z-[40]">
      <header className="relative h-[76px] mx-auto bg-[#222325] border-b border-[#B29460]/20 text-[#F3EFE7] transition-colors">
        <nav className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between w-full h-full">
          {/* 1. SOL: Gerçek Nizamlar Baskı Vektör Logosu */}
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

          {/* 2. ORTA: Mağaza, Koleksiyon ve Tasarım Oluştur (Desktop) */}
          <div className="hidden min-[1440px]:flex items-center gap-x-4 h-full">
            {dtfNavigation.map((item) => (
              item.children ? <details key={item.name} className="relative group">
                <summary className="cursor-pointer text-xs font-semibold py-3">{item.title || t(item.name)}</summary>
                <div className="absolute left-0 top-full min-w-56 rounded-lg bg-[#222325] border border-[#B29460]/30 p-2 shadow-xl">
                  {item.children.map((child) => <LocalizedClientLink key={child.name} href={child.href} className="block px-3 py-2 text-sm hover:text-[#B29460]">{child.title || t(child.name)}</LocalizedClientLink>)}
                </div>
              </details> : <LocalizedClientLink key={item.name} href={item.href} className="text-xs font-semibold hover:text-[#B29460]">{item.title || t(item.name)}</LocalizedClientLink>
            ))}

          </div>

          {/* 3. SAĞ: Kurumsal Web, Arama, Hesap, Sepet ve Menü */}
          <div className="flex items-center gap-x-2 sm:gap-x-3.5 h-full justify-end flex-none shrink-0 min-w-0">
            {/* Kurumsal Web Linki (Geniş Ekran) */}
            <div className="hidden min-[1440px]:flex items-center shrink-0">
              <a
                href="https://nizamlarbaski.com"
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-[#F3EFE7]/70 hover:text-[#B29460] transition-colors py-1.5 px-2.5 rounded hover:bg-white/5"
              >
                {t("corporateWebsite")} ↗
              </a>
            </div>

            <div className="hidden min-[1440px]:block h-4 w-[1px] bg-[#B29460]/20 shrink-0" />

            {/* Arama */}
            <NavbarLanguage />
            <Search />

            {/* Hesabım (Desktop) */}
            <LocalizedClientLink
              className="hidden sm:flex relative w-10 h-10 items-center justify-center shrink-0 text-[#F3EFE7]/80 hover:text-[#B29460] transition-colors rounded-full hover:bg-white/5 focus:outline-none"
              href="/account"
              data-testid="nav-account-link"
              aria-label={t("myAccount")}
              title={t("myAccount")}
            >
              <User size="20" color="currentColor" />
            </LocalizedClientLink>

            {/* Sepet Dropdown / Butonu */}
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

            {/* Hamburger Menü (SideMenu) */}
            <div className="flex items-center h-full shrink-0">
              <SideMenu regions={regions} countryCode={countryCode} navigation={dtfNavigation} />
            </div>
          </div>
        </nav>
      </header>
    </div>
  )
}
