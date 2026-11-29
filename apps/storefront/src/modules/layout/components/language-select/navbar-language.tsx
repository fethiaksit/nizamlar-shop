"use client"

import ReactCountryFlag from "react-country-flag"
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react"
import { Globe, ChevronDown, Check } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, useTransition, type RefObject } from "react"
import { setUiLocale } from "@lib/i18n/actions"
import { useTranslation } from "@lib/i18n/client"
import {
  NavbarPanelDismiss,
  announceNavbarPanel,
} from "@lib/hooks/use-navbar-panel"

function OutsidePointerDismiss({
  open,
  close,
  containerRef,
}: {
  open: boolean
  close: () => void
  containerRef: RefObject<HTMLDivElement | null>
}) {
  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        close()
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [open, close, containerRef])

  return null
}

export default function NavbarLanguage() {
  const { locale, t } = useTranslation()
  const router = useRouter()
  const containerRef = useRef<HTMLDivElement>(null)
  const [pending, startTransition] = useTransition()
  const [failed, setFailed] = useState(false)

  return (
    <div ref={containerRef} className="relative shrink-0">
      <Menu as="div" className="relative">
        {({ open, close }) => (
          <>
            <NavbarPanelDismiss id="language" close={close} />
            <OutsidePointerDismiss
              open={open}
              close={close}
              containerRef={containerRef}
            />
            <MenuButton
              data-testid="nav-language-button"
              aria-label={t("language")}
              disabled={pending}
              onClick={() => announceNavbarPanel("language")}
              className="flex h-10 min-w-10 items-center justify-center gap-1 rounded-full px-1 text-[11px] text-[#F3EFE7]/80 transition-colors hover:bg-white/5 hover:text-[#B29460] disabled:opacity-50 sm:px-2"
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span>{locale.toUpperCase()}</span>
              <ChevronDown
                className="hidden h-3 w-3 sm:block"
                aria-hidden="true"
              />
            </MenuButton>
            <MenuItems className="absolute right-0 top-full z-[80] mt-2 w-48 rounded-lg border border-[#B29460]/30 bg-[#222325] p-1 text-sm text-[#F3EFE7] shadow-2xl focus:outline-none">
              {(
                [
                  { code: "en", label: "English — EN", flag: "US" },
                  { code: "tr", label: "Türkçe — TR", flag: "TR" },
                ] as const
              ).map((option) => (
                <MenuItem key={option.code}>
                  <button
                    type="button"
                    lang={option.code}
                    aria-current={locale === option.code ? "true" : undefined}
                    className="flex min-h-10 w-full items-center gap-2 rounded px-3 py-2 text-left transition-colors data-focus:bg-white/5 data-focus:text-[#B29460]"
                    onClick={() => {
                      setFailed(false)
                      startTransition(async () => {
                        try {
                          await setUiLocale(option.code)
                          router.refresh()
                        } catch {
                          setFailed(true)
                        }
                      })
                    }}
                  >
                    <ReactCountryFlag
                      svg
                      countryCode={option.flag}
                      aria-hidden="true"
                      style={{ width: "16px", height: "16px" }}
                    />
                    <span>{option.label}</span>
                    {locale === option.code && (
                      <Check
                        className="ml-auto h-4 w-4 text-[#B29460]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </MenuItem>
              ))}
            </MenuItems>
            {failed && (
              <span
                role="alert"
                className="absolute right-0 top-full w-56 rounded bg-[#222325] p-2 text-xs text-[#F3EFE7]"
              >
                {t("languageError")}
              </span>
            )}
          </>
        )}
      </Menu>
    </div>
  )
}
