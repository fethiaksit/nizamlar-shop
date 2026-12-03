"use client"

import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
  Transition,
} from "@headlessui/react"
import { Fragment, useMemo } from "react"
import ReactCountryFlag from "react-country-flag"

import { StateType } from "@lib/hooks/use-toggle-state"
import { useTranslation } from "@lib/i18n/client"
import type { Locale } from "@lib/i18n/dictionaries"
import { useParams, usePathname } from "next/navigation"
import { updateRegion } from "@lib/data/cart"
import { HttpTypes } from "@medusajs/types"

type CountryOption = {
  country: string
  region: string
  label: string
}

type CountrySelectProps = {
  toggleState: StateType
  regions: HttpTypes.StoreRegion[]
  onSelectComplete?: () => void
}

function formatCountryName(
  iso2: string,
  fallback: string,
  locale: Locale
): string {
  const normalized = iso2.toLowerCase()
  if (normalized === "tr") {
    return locale === "tr" ? "Türkiye" : "Turkey"
  }
  if (normalized === "us") {
    return locale === "tr" ? "Amerika Birleşik Devletleri" : "United States"
  }
  try {
    const displayNames = new Intl.DisplayNames(
      [locale === "tr" ? "tr-TR" : "en-US"],
      { type: "region" }
    )
    return displayNames.of(normalized.toUpperCase()) || fallback
  } catch {
    return fallback
  }
}

const CountrySelect = ({
  toggleState,
  regions,
  onSelectComplete,
}: CountrySelectProps) => {
  const { locale, t } = useTranslation()

  const params = useParams()
  const countryCode =
    typeof params?.countryCode === "string"
      ? params.countryCode.toLowerCase()
      : "tr"
  const pathname = usePathname() || "/"
  const currentPath =
    pathname.replace(new RegExp(`^/${countryCode}(?=/|$)`, "i"), "") || ""

  const { state, close, toggle } = toggleState

  const options = useMemo(() => {
    const rawOptions: CountryOption[] =
      regions
        ?.flatMap(
          (r) =>
            r.countries?.map((c) => {
              const iso = (c.iso_2 ?? "").toLowerCase()
              return {
                country: iso,
                region: r.id,
                label: formatCountryName(iso, c.display_name ?? iso, locale),
              }
            }) ?? []
        )
        .filter((o): o is CountryOption => Boolean(o?.country)) ?? []

    if (!rawOptions.some((o) => o.country === "us") && regions?.length) {
      rawOptions.push({
        country: "us",
        region: regions[0].id,
        label: formatCountryName("us", "United States", locale),
      })
    }

    const deduped = new Map<string, CountryOption>()
    for (const opt of rawOptions) {
      if (!deduped.has(opt.country)) {
        deduped.set(opt.country, opt)
      }
    }

    return Array.from(deduped.values()).sort((a, b) =>
      a.label.localeCompare(b.label, locale === "tr" ? "tr" : "en")
    )
  }, [regions, locale])

  const current = useMemo<CountryOption>(
    () =>
      options.find((o) => o.country === countryCode) ?? {
        country: countryCode,
        region: regions?.[0]?.id ?? "",
        label: formatCountryName(
          countryCode,
          countryCode.toUpperCase(),
          locale
        ),
      },
    [options, countryCode, regions, locale]
  )

  const handleChange = (option: CountryOption) => {
    close()
    onSelectComplete?.()
    updateRegion(option.country, currentPath)
  }

  return (
    <div className="w-full min-w-0">
      <Listbox as="div" className="relative w-full min-w-0" onChange={handleChange} value={current}>
        <ListboxButton
          type="button"
          data-testid="country-select-button"
          onClick={() => toggle()}
          className="py-1.5 w-full min-w-0 text-left focus:outline-none"
        >
          <div className="txt-compact-small flex items-center justify-between gap-x-2 w-full min-w-0">
            <span className="text-[#C9C1B5] shrink-0">{t("shippingTo")}:</span>
            {current && (
              <span className="txt-compact-small flex items-center gap-x-2 min-w-0 truncate font-semibold text-[#F3EFE7]">
                <ReactCountryFlag
                  svg
                  style={{
                    width: "16px",
                    height: "16px",
                    flexShrink: 0,
                  }}
                  countryCode={current.country.toUpperCase()}
                />
                <span className="truncate">{current.label}</span>
              </span>
            )}
          </div>
        </ListboxButton>

        <div className="relative w-full min-w-0">
          <Transition
            show={state}
            as={Fragment}
            enter="transition ease-out duration-150"
            enterFrom="opacity-0 translate-y-1"
            enterTo="opacity-100 translate-y-0"
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100 translate-y-0"
            leaveTo="opacity-0 translate-y-1"
          >
            <ListboxOptions
              static
              data-testid="country-select-options"
              className="absolute bottom-9 left-0 right-0 max-h-[240px] overflow-y-auto z-[90] bg-[#2B2C2F] border border-[#B29460]/35 shadow-2xl text-xs text-[#F3EFE7] no-scrollbar rounded-xl p-1 w-full"
            >
              {options.map((o) => (
                <ListboxOption
                  key={o.country}
                  value={o}
                  className="py-2 px-3 rounded-lg hover:bg-white/10 data-[selected]:text-[#B29460] cursor-pointer flex items-center gap-x-2.5 transition-colors"
                >
                  <ReactCountryFlag
                    svg
                    style={{
                      width: "16px",
                      height: "16px",
                      flexShrink: 0,
                    }}
                    countryCode={o.country.toUpperCase()}
                  />
                  <span className="truncate font-medium">{o.label}</span>
                </ListboxOption>
              ))}
            </ListboxOptions>
          </Transition>
        </div>
      </Listbox>
    </div>
  )
}

export default CountrySelect
