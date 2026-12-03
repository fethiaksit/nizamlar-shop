import type { TranslationKey } from "@lib/i18n/dictionaries"

export type DtfNavigationItem = {
  id: string
  name: TranslationKey
  href: string
  children?: DtfNavigationItem[]
  highlight?: boolean
  external?: boolean
  testId?: string
}

export const CORPORATE_WEB_URL = "https://nizamlarbaski.com"

export const dtfNavigation: DtfNavigationItem[] = [
  { id: "home", name: "home", href: "/", testId: "home-link" },
  {
    id: "dtf-print",
    name: "dtfPrint",
    href: "/dtf",
    testId: "dtf-print-link",
    children: [
      {
        id: "gang-sheet-builder",
        name: "gangSheetBuilder",
        href: "/gang-sheet-builder",
        highlight: true,
        testId: "gang-sheet-builder-link",
      },
      {
        id: "dtf-upload",
        name: "dtfUpload",
        href: "/dtf/upload",
        testId: "dtf-upload-link",
      },
      {
        id: "dtf-custom",
        name: "dtfCustom",
        href: "/dtf/upload?mode=custom",
        testId: "dtf-custom-link",
      },
      {
        id: "dtf-ready",
        name: "dtfReady",
        href: "/dtf/ready-transfers",
        testId: "dtf-ready-link",
      },
      {
        id: "dtf-wholesale",
        name: "dtfWholesale",
        href: "/dtf/wholesale",
        testId: "dtf-wholesale-link",
      },
    ],
  },
  {
    id: "textiles",
    name: "dtfTextiles",
    href: "/textiles",
    testId: "textiles-link",
    children: [
      {
        id: "tshirts",
        name: "tshirts",
        href: "/categories/shirts",
        testId: "tshirts-link",
      },
      {
        id: "collections",
        name: "collectionsPlural",
        href: "/store",
        testId: "collections-link",
      },
      {
        id: "dtf-studio",
        name: "dtfStudio",
        href: "/textiles#tshirt3d-experience",
        testId: "dtf-studio-link",
      },
    ],
  },
  {
    id: "how-to-apply",
    name: "howToApply",
    href: "/how-to-apply",
    testId: "how-to-apply-link",
  },
  {
    id: "track-order",
    name: "trackOrder",
    href: "/order-tracking",
    testId: "track-order-link",
  },
  {
    id: "contact",
    name: "contact",
    href: "/contact",
    testId: "contact-link",
  },
]
