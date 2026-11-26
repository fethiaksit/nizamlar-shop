import type { TranslationKey } from "@lib/i18n/dictionaries"

export type DtfNavigationItem = { name: TranslationKey; href: string; children?: DtfNavigationItem[]; highlight?: boolean }
export const dtfNavigation: DtfNavigationItem[] = [
  { name: "home", href: "/" },
  { name: "dtfPrint", href: "/dtf", children: [
    { name: "gangSheetBuilder", href: "/gang-sheet-builder", highlight: true },
    { name: "dtfUpload", href: "/dtf/upload" },
    { name: "dtfCustom", href: "/dtf/upload?mode=custom" },
    { name: "dtfReady", href: "/dtf" },
  ] },
  { name: "dtfWholesale", href: "/dtf/wholesale" },
  { name: "dtfTextiles", href: "/textiles", children: [
    { name: "shop", href: "/store" },
    { name: "collections", href: "/textiles#popular-products" },
    { name: "dtfStudio", href: "/textiles#tshirt3d-experience" },
  ] },
  { name: "howToApply", href: "/how-to-apply" },
  { name: "trackOrder", href: "/order-tracking" },
]
