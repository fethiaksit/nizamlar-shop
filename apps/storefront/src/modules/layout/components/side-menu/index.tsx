"use client"

import { useTranslation } from "@lib/i18n/client"
import useNavbarPanel, {
  announceNavbarPanel,
} from "@lib/hooks/use-navbar-panel"
import useToggleState from "@lib/hooks/use-toggle-state"
import { ArrowRightMini, BarsThree, ChevronDownMini, XMark } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Text, clx } from "@modules/common/components/ui"
import {
  buildStorefrontNavigation,
  type SideMenuSection,
  type StorefrontNavigationModel,
} from "@modules/dtf-first/managed-navigation"
import Image from "next/image"
import { usePathname, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import CountrySelect from "../country-select"

type SideMenuProps = {
  regions: HttpTypes.StoreRegion[] | null
  countryCode?: string
  navigationModel?: StorefrontNavigationModel
}

const SideMenu = ({
  regions,
  countryCode,
  navigationModel,
}: SideMenuProps) => {
  const { locale, t } = useTranslation()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchKey = searchParams?.toString() ?? ""

  const [isOpen, setIsOpen] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    "dtf-print": true,
    textiles: true,
  })
  const countryToggleState = useToggleState()

  const resolvedModel = useMemo(
    () =>
      navigationModel ??
      buildStorefrontNavigation({
        locale,
        countryCode,
      }),
    [navigationModel, locale, countryCode]
  )

  const closeCountrySelect = countryToggleState.close

  const closeMenu = useCallback(() => {
    setIsOpen(false)
    closeCountrySelect()
  }, [closeCountrySelect])

  useNavbarPanel("menu", closeMenu)

  // Automatically close menu and unlock scroll ONLY when route or query actually changes
  const prevRouteKeyRef = useRef(`${pathname}?${searchKey}`)
  useEffect(() => {
    const nextRouteKey = `${pathname}?${searchKey}`
    if (prevRouteKeyRef.current !== nextRouteKey) {
      prevRouteKeyRef.current = nextRouteKey
      setIsOpen(false)
      closeCountrySelect()
    }
  }, [pathname, searchKey, closeCountrySelect])

  // Manage body scroll lock cleanly and deterministically
  useEffect(() => {
    if (!isOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  // Dismiss on Escape key
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, closeMenu])

  const handleToggleOpen = () => {
    if (!isOpen) {
      announceNavbarPanel("menu")
      setIsOpen(true)
    } else {
      closeMenu()
    }
  }

  const toggleGroup = (sectionId: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [sectionId]: !(prev[sectionId] ?? true),
    }))
  }

  const renderSection = (section: SideMenuSection) => {
    const isExpanded = section.collapsible
      ? expandedGroups[section.id] ?? section.defaultExpanded ?? true
      : true

    return (
      <div
        key={section.id}
        className="w-full border-t border-white/10 pt-2.5 first:border-t-0 first:pt-0"
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          {section.href ? (
            <LocalizedClientLink
              href={section.href}
              onClick={closeMenu}
              data-testid={`side-section-${section.id}-link`}
              className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B29460] hover:text-[#F3EFE7] transition-colors py-1"
            >
              {section.title}
            </LocalizedClientLink>
          ) : (
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B29460] py-1">
              {section.title}
            </span>
          )}

          {section.collapsible && (
            <button
              type="button"
              onClick={() => toggleGroup(section.id)}
              aria-expanded={isExpanded}
              aria-controls={`side-submenu-${section.id}`}
              aria-label={`${section.title} — ${t("toggleSubmenu")}`}
              data-testid={`submenu-toggle-${section.id}`}
              className="p-1 rounded-md text-[#C9C1B5] hover:text-[#B29460] hover:bg-white/5 transition-colors"
            >
              <ChevronDownMini
                className={clx(
                  "w-4 h-4 transition-transform duration-150",
                  isExpanded ? "rotate-180 text-[#B29460]" : ""
                )}
              />
            </button>
          )}
        </div>

        {isExpanded && (
          <ul
            id={`side-submenu-${section.id}`}
            className="flex flex-col gap-0.5 pl-1"
          >
            {section.items.map((item) => (
              <li key={`${section.id}-${item.id}-${item.href}`} className="w-full">
                <LocalizedClientLink
                  href={item.href}
                  onClick={closeMenu}
                  data-testid={
                    item.testId ||
                    `${item.id.toLowerCase().replace(/\s+/g, "-")}-link`
                  }
                  className={clx(
                    "text-[13px] font-medium tracking-tight transition-colors flex items-center justify-between w-full py-1.5 px-2 rounded-lg hover:bg-white/5",
                    item.highlight
                      ? "text-[#F3EFE7] font-semibold"
                      : "text-[#F3EFE7]/90 hover:text-[#B29460]"
                  )}
                >
                  <span className="truncate">
                    {item.title || t(item.name)}
                  </span>
                  {item.highlight && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#B29460]/20 text-[#B29460] border border-[#B29460]/40 uppercase tracking-widest shrink-0 ml-2">
                      DTF
                    </span>
                  )}
                </LocalizedClientLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <div className="flex items-center h-full shrink-0">
      <button
        type="button"
        data-testid="nav-menu-button"
        aria-label={t("openMenu")}
        aria-expanded={isOpen}
        aria-controls="nizamlar-side-menu-drawer"
        onClick={handleToggleOpen}
        className="relative w-10 h-10 flex items-center justify-center shrink-0 text-[#F3EFE7]/80 hover:text-[#B29460] focus:outline-none transition-colors rounded-full hover:bg-white/5"
      >
        <BarsThree className="w-5 h-5 shrink-0" />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm pointer-events-auto"
            onClick={closeMenu}
            data-testid="side-menu-backdrop"
            aria-hidden="true"
          />

          <div
            id="nizamlar-side-menu-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Site Navigation"
            className="flex flex-col fixed top-0 right-0 w-[min(340px,calc(100vw-16px))] max-w-full h-[100dvh] z-[70] p-2.5 sm:p-3.5 text-sm text-brand-cream-light pointer-events-auto"
          >
            <div
              data-testid="nav-menu-popup"
              className="flex flex-col h-full bg-[#222325] border border-[#B29460]/30 shadow-2xl rounded-2xl justify-between p-4 sm:p-5 overflow-y-auto overscroll-contain"
            >
              {/* Top Header: Logo + Close */}
              <div
                className="flex justify-between items-center border-b border-[#B29460]/20 pb-3 shrink-0"
                id="xmark"
              >
                <LocalizedClientLink
                  href="/"
                  onClick={closeMenu}
                  className="inline-flex items-center focus:outline-none"
                >
                  <Image
                    src="/brand/logo-light.svg"
                    alt="Nizamlar Baskı"
                    width={136}
                    height={28}
                    className="h-6 w-auto object-contain"
                  />
                </LocalizedClientLink>
                <button
                  type="button"
                  data-testid="close-menu-button"
                  onClick={closeMenu}
                  aria-label={t("closeMenu")}
                  className="p-1.5 rounded-lg bg-white/5 text-[#F3EFE7] hover:text-[#B29460] border border-[#B29460]/20 transition-colors shrink-0"
                >
                  <XMark className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Sections */}
              <nav
                aria-label="Mobile and side navigation"
                className="flex flex-col gap-2.5 py-3 flex-1"
              >
                <LocalizedClientLink
                  href={resolvedModel.sideMenuHome.href}
                  onClick={closeMenu}
                  data-testid="home-link"
                  className="text-[13px] font-bold tracking-tight text-[#F3EFE7] hover:text-[#B29460] transition-colors flex items-center justify-between w-full py-1.5 px-2 rounded-lg hover:bg-white/5"
                >
                  <span>
                    {resolvedModel.sideMenuHome.title || t("home")}
                  </span>
                </LocalizedClientLink>

                {resolvedModel.sideMenuSections.map(renderSection)}

                {/* Corporate Web External Link */}
                <div className="w-full pt-2 border-t border-white/10">
                  <a
                    href={resolvedModel.corporateLink.href}
                    target="_blank"
                    rel="noreferrer"
                    data-testid="corporate-web-link"
                    onClick={closeMenu}
                    className="text-[13px] font-semibold text-[#F3EFE7]/75 hover:text-[#B29460] transition-colors flex items-center justify-between w-full py-1.5 px-2 rounded-lg hover:bg-white/5"
                  >
                    <span>{resolvedModel.corporateLink.title}</span>
                    <span className="text-xs text-[#B29460]" aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </div>
              </nav>

              {/* Bottom Region Selector & Copyright */}
              <div className="flex flex-col gap-y-2.5 border-t border-[#B29460]/20 pt-3 text-[#DED9CF] shrink-0 min-w-0">
                {regions && (
                  <div className="flex items-center justify-between gap-2 w-full min-w-0">
                    <div className="flex-1 min-w-0">
                      <CountrySelect
                        toggleState={countryToggleState}
                        regions={regions}
                        onSelectComplete={closeMenu}
                      />
                    </div>
                    <button
                      type="button"
                      aria-label={t("shippingTo")}
                      onClick={() => countryToggleState.toggle()}
                      className="p-1 text-[#C9C1B5] hover:text-[#B29460] shrink-0"
                    >
                      <ArrowRightMini
                        className={clx(
                          "transition-transform duration-150",
                          countryToggleState.state ? "-rotate-90 text-[#B29460]" : ""
                        )}
                      />
                    </button>
                  </div>
                )}
                <Text className="txt-compact-small text-[#C9C1B5] text-[11px] leading-snug">
                  © {new Date().getFullYear()} Nizamlar Baskı. {t("copyright")}
                </Text>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default SideMenu
