"use client"

import { useTranslation } from "@lib/i18n/client"
import useNavbarPanel, {
  announceNavbarPanel,
} from "@lib/hooks/use-navbar-panel"
import { ChevronDownMini } from "@medusajs/icons"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { clx } from "@modules/common/components/ui"
import type { ManagedDtfNavigationItem } from "@modules/dtf-first/managed-navigation"
import { usePathname, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

export default function DesktopNavMenu({
  items,
}: {
  items: ManagedDtfNavigationItem[]
}) {
  const { t } = useTranslation()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchKey = searchParams?.toString() ?? ""
  const containerRef = useRef<HTMLDivElement>(null)
  const [openId, setOpenId] = useState<string | null>(null)

  const closeDropdowns = useCallback(() => {
    setOpenId(null)
  }, [])

  useNavbarPanel("desktop-nav", closeDropdowns)

  useEffect(() => {
    setOpenId(null)
  }, [pathname, searchKey])

  useEffect(() => {
    if (!openId) return
    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpenId(null)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenId(null)
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [openId])

  return (
    <div
      ref={containerRef}
      className="hidden xl:flex items-center gap-x-4 2xl:gap-x-6 h-full"
    >
      {items.map((item) => {
        const label = item.title || t(item.name)

        if (item.children?.length) {
          const isOpen = openId === item.id
          return (
            <div key={item.id} className="relative h-full flex items-center">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-haspopup="menu"
                data-testid={`nav-dropdown-${item.id}`}
                onClick={() => {
                  announceNavbarPanel("desktop-nav")
                  setOpenId((prev) => (prev === item.id ? null : item.id))
                }}
                className={clx(
                  "inline-flex items-center gap-1 text-xs font-semibold py-2 px-2 rounded-md transition-colors",
                  isOpen
                    ? "text-[#B29460] bg-white/5"
                    : "text-[#F3EFE7] hover:text-[#B29460] hover:bg-white/5"
                )}
              >
                <span>{label}</span>
                <ChevronDownMini
                  className={clx(
                    "w-3.5 h-3.5 transition-transform duration-150",
                    isOpen ? "rotate-180 text-[#B29460]" : "text-[#C9C1B5]"
                  )}
                />
              </button>

              {isOpen && (
                <div
                  role="menu"
                  data-testid={`nav-dropdown-panel-${item.id}`}
                  className="absolute left-0 top-[calc(100%-8px)] z-[55] min-w-[240px] rounded-xl bg-[#222325] border border-[#B29460]/35 p-2 shadow-2xl"
                >
                  <LocalizedClientLink
                    href={item.href}
                    onClick={closeDropdowns}
                    className="flex items-center justify-between px-3 py-2 mb-1 text-[11px] font-bold uppercase tracking-wider text-[#B29460] hover:text-[#F3EFE7] border-b border-white/10 transition-colors"
                  >
                    <span>{label}</span>
                    <span aria-hidden="true">→</span>
                  </LocalizedClientLink>
                  {item.children.map((child) => (
                    <LocalizedClientLink
                      key={child.id}
                      href={child.href}
                      onClick={closeDropdowns}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-[#F3EFE7] hover:bg-white/5 hover:text-[#B29460] transition-colors"
                    >
                      <span>{child.title || t(child.name)}</span>
                      {child.highlight && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#B29460]/20 text-[#B29460] border border-[#B29460]/40 uppercase">
                          DTF
                        </span>
                      )}
                    </LocalizedClientLink>
                  ))}
                </div>
              )}
            </div>
          )
        }

        return (
          <LocalizedClientLink
            key={item.id}
            href={item.href}
            className="text-xs font-semibold text-[#F3EFE7] hover:text-[#B29460] transition-colors py-2 px-1.5 whitespace-nowrap"
          >
            {label}
          </LocalizedClientLink>
        )
      })}
    </div>
  )
}
