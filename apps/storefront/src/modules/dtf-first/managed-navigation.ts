import {
  localizedContent,
  translate,
  type Locale,
  type TranslationKey,
} from "@lib/i18n/dictionaries"
import type { HttpTypes } from "@medusajs/types"
import {
  CORPORATE_WEB_URL,
  dtfNavigation,
  type DtfNavigationItem,
} from "./navigation"

export type ManagedDtfNavigationItem = Omit<DtfNavigationItem, "children"> & {
  title?: string
  children?: ManagedDtfNavigationItem[]
}

export type SideMenuSection = {
  id: string
  title: string
  href?: string
  collapsible?: boolean
  defaultExpanded?: boolean
  items: ManagedDtfNavigationItem[]
}

export type FooterColumnModel = {
  id: string
  title: string
  links: {
    id: string
    title: string
    href: string
    external?: boolean
  }[]
}

export type StorefrontNavigationModel = {
  headerItems: ManagedDtfNavigationItem[]
  sideMenuHome: ManagedDtfNavigationItem
  sideMenuSections: SideMenuSection[]
  corporateLink: {
    title: string
    href: string
    external: true
  }
  footerBrand: {
    name: string
    subtitle: string
    description: string
    bottomCopyright: string
    bottomNote: string
  }
  footerColumns: FooterColumnModel[]
}

const KNOWN_COUNTRY_PREFIX_RE =
  /^\/(tr|us|dk|fr|de|it|es|se|gb)(?=\/|$|\?|#)/i

const LEGACY_HREF_MAP: Record<string, string | null> = {
  "/#tshirt3d-experience": "/textiles#tshirt3d-experience",
  "#tshirt3d-experience": "/textiles#tshirt3d-experience",
  "/#collection-rack": "/textiles#popular-products",
  "#collection-rack": "/textiles#popular-products",
  "/#popular-products": "/textiles#popular-products",
  "#popular-products": "/textiles#popular-products",
  "/#print-services": "/dtf",
  "#print-services": "/dtf",
  "/#bulk-production": "/dtf/wholesale",
  "#bulk-production": "/dtf/wholesale",
  "/about": null,
}

const CATEGORY_FALLBACK_TRANSLATIONS: Record<
  string,
  { tr: string; en: string }
> = {
  shirts: { tr: "Tişörtler", en: "T-Shirts" },
  "t-shirts": { tr: "Tişörtler", en: "T-Shirts" },
  tshirts: { tr: "Tişörtler", en: "T-Shirts" },
  sweatshirts: { tr: "Sweatshirtler", en: "Sweatshirts" },
  hoodies: { tr: "Sweatshirtler", en: "Sweatshirts" },
  pants: { tr: "Pantolonlar", en: "Pants" },
  trousers: { tr: "Pantolonlar", en: "Pants" },
  merch: { tr: "Aksesuar & Tekstil", en: "Merch & Accessories" },
  accessories: { tr: "Aksesuar & Tekstil", en: "Merch & Accessories" },
}

const ENGLISH_TO_TURKISH_CATEGORY_NAMES: Record<string, string> = {
  shirts: "Tişörtler",
  "t-shirts": "Tişörtler",
  sweatshirts: "Sweatshirtler",
  pants: "Pantolonlar",
  merch: "Aksesuar & Tekstil",
}

export function sanitizeNavigationHref(rawHref: string): string | null {
  const trimmed = rawHref.trim()
  if (!trimmed) return null
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed
  }

  let normalized = trimmed.replace(KNOWN_COUNTRY_PREFIX_RE, "")
  if (!normalized) {
    normalized = "/"
  }
  if (!normalized.startsWith("/") && !normalized.startsWith("#")) {
    normalized = `/${normalized}`
  }

  if (Object.prototype.hasOwnProperty.call(LEGACY_HREF_MAP, normalized)) {
    return LEGACY_HREF_MAP[normalized]
  }

  if (normalized.length > 1 && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1)
  }

  return normalized
}

export function localizeCategoryName(
  category: Pick<HttpTypes.StoreProductCategory, "name" | "handle" | "metadata">,
  locale: Locale
): string {
  const fromMetadata = localizedContent(
    "",
    (category.metadata as Record<string, unknown> | null) || null,
    "name",
    locale
  )
  if (fromMetadata.trim()) {
    return fromMetadata.trim()
  }

  const handleKey = (category.handle || "").toLowerCase()
  if (CATEGORY_FALLBACK_TRANSLATIONS[handleKey]) {
    return CATEGORY_FALLBACK_TRANSLATIONS[handleKey][locale]
  }

  const rawName = (category.name || "").trim()
  if (locale === "tr") {
    const mapped = ENGLISH_TO_TURKISH_CATEGORY_NAMES[rawName.toLowerCase()]
    if (mapped) return mapped
  }

  return rawName
}

export function localizeCategoryDescription(
  category: Pick<
    HttpTypes.StoreProductCategory,
    "description" | "handle" | "metadata"
  >,
  locale: Locale
): string {
  const fromMetadata = localizedContent(
    "",
    (category.metadata as Record<string, unknown> | null) || null,
    "description",
    locale
  )
  if (fromMetadata.trim()) {
    return fromMetadata.trim()
  }
  return category.description || ""
}

type AdminLabelEntry = {
  titleTr?: string
  titleEn?: string
}

function collectAdminLabels(value: unknown): {
  byHref: Map<string, AdminLabelEntry>
  customTopItems: { href: string; titleTr: string; titleEn?: string }[]
} {
  const byHref = new Map<string, AdminLabelEntry>()
  const customTopItems: { href: string; titleTr: string; titleEn?: string }[] =
    []

  const canonicalHrefs = new Set<string>()
  const collectCanonical = (items: DtfNavigationItem[]) => {
    for (const item of items) {
      canonicalHrefs.add(item.href)
      if (item.children) collectCanonical(item.children)
    }
  }
  collectCanonical(dtfNavigation)

  function visit(items: unknown, isTopLevel: boolean) {
    if (!Array.isArray(items)) return
    for (const entry of items.slice(0, 100)) {
      if (!entry || typeof entry !== "object") continue
      const row = entry as Record<string, unknown>
      if (typeof row.href === "string") {
        const cleanHref = sanitizeNavigationHref(row.href)
        const titleTr =
          typeof row.title === "string" ? row.title.trim().slice(0, 120) : ""
        const titleEn =
          typeof row.title_en === "string"
            ? row.title_en.trim().slice(0, 120)
            : undefined

        // Ignore legacy "/store -> Koleksiyon" collision that caused duplicate "Koleksiyon" items
        const isLegacyStoreCollision =
          cleanHref === "/store" &&
          /^koleksiyon$/i.test(titleTr) &&
          !row.title_en

        if (cleanHref && titleTr && !isLegacyStoreCollision) {
          byHref.set(cleanHref, { titleTr, titleEn })
          if (
            isTopLevel &&
            !canonicalHrefs.has(cleanHref) &&
            !cleanHref.startsWith("/account") &&
            !cleanHref.startsWith("/cart") &&
            !cleanHref.startsWith("/search")
          ) {
            customTopItems.push({ href: cleanHref, titleTr, titleEn })
          }
        }
      }
      if (Array.isArray(row.children)) visit(row.children, false)
      if (Array.isArray(row.links)) visit(row.links, false)
    }
  }

  visit(value, true)
  return { byHref, customTopItems }
}

function resolveItemTitle(
  item: { name: TranslationKey; href: string },
  locale: Locale,
  adminByHref: Map<string, AdminLabelEntry>
): string {
  const adminEntry = adminByHref.get(item.href)
  if (locale === "tr" && adminEntry?.titleTr) {
    return adminEntry.titleTr
  }
  if (locale === "en" && adminEntry?.titleEn) {
    return adminEntry.titleEn
  }
  return translate(locale, item.name)
}

function dedupeItems<T extends { href: string; title?: string }>(items: T[]): T[] {
  const seenHrefs = new Set<string>()
  const seenTitles = new Set<string>()
  const result: T[] = []

  for (const item of items) {
    const hrefKey = item.href.trim().toLowerCase()
    const titleKey = (item.title || "").trim().toLowerCase()
    if (seenHrefs.has(hrefKey)) continue
    if (titleKey && seenTitles.has(titleKey)) continue
    seenHrefs.add(hrefKey)
    if (titleKey) seenTitles.add(titleKey)
    result.push(item)
  }
  return result
}

function resolveCategoryLink(
  categories: HttpTypes.StoreProductCategory[],
  preferredHandle: string,
  fallbackKey: TranslationKey,
  locale: Locale,
  fallbackHref: string
): { id: string; title: string; href: string; name: TranslationKey; testId: string } {
  const matched = categories.find(
    (c) => (c.handle || "").toLowerCase() === preferredHandle.toLowerCase()
  )
  if (matched?.handle) {
    return {
      id: `cat-${matched.handle}`,
      name: fallbackKey,
      title: localizeCategoryName(matched, locale),
      href: `/categories/${matched.handle}`,
      testId: `category-${matched.handle}-link`,
    }
  }
  return {
    id: `cat-${preferredHandle}`,
    name: fallbackKey,
    title: translate(locale, fallbackKey),
    href: fallbackHref,
    testId: `category-${preferredHandle}-link`,
  }
}

/** Backward-compatible helper for components expecting ManagedDtfNavigationItem[] */
export function managedDtfNavigation(
  value: unknown,
  locale: Locale = "tr"
): ManagedDtfNavigationItem[] {
  const { byHref, customTopItems } = collectAdminLabels(value)

  function apply(items: DtfNavigationItem[]): ManagedDtfNavigationItem[] {
    const mapped = items.map((item) => ({
      ...item,
      title: resolveItemTitle(item, locale, byHref),
      children: item.children ? dedupeItems(apply(item.children)) : undefined,
    }))
    return dedupeItems(mapped)
  }

  const base = apply(dtfNavigation)
  const extras: ManagedDtfNavigationItem[] = customTopItems.map((custom, idx) => ({
    id: `admin-custom-${idx}`,
    name: "shop" as TranslationKey,
    href: custom.href,
    title: locale === "en" ? custom.titleEn || custom.titleTr : custom.titleTr,
    external: /^https?:\/\//i.test(custom.href),
    testId: `admin-nav-${idx}-link`,
  }))

  return dedupeItems([...base, ...extras])
}

/**
 * Single centralized navigation source for Navbar, SideMenu, and Footer.
 * Dynamically merges Medusa category handles, locale dictionaries, and Admin site-management overrides.
 */
export function buildStorefrontNavigation({
  locale,
  countryCode,
  siteSettings,
  categories = [],
}: {
  locale: Locale
  countryCode?: string
  siteSettings?: Record<string, unknown> | null
  categories?: HttpTypes.StoreProductCategory[]
}): StorefrontNavigationModel {
  const isUs = (countryCode || "").toLowerCase() === "us"
  const navRaw = siteSettings?.navigation_items
  const footerRaw = siteSettings?.footer_columns
  const { byHref: navLabels, customTopItems } = collectAdminLabels(navRaw)
  const { byHref: footerLabels } = collectAdminLabels(footerRaw)
  const mergedLabels = new Map<string, AdminLabelEntry>([
    ...footerLabels.entries(),
    ...navLabels.entries(),
  ])

  const rootCategories = categories.filter((c) => !c.parent_category_id)
  const shirtsLink = resolveCategoryLink(
    rootCategories,
    "shirts",
    "tshirts",
    locale,
    "/categories/shirts"
  )
  const sweatshirtsLink = resolveCategoryLink(
    rootCategories,
    "sweatshirts",
    "sweatshirts",
    locale,
    "/categories/sweatshirts"
  )
  const pantsLink = resolveCategoryLink(
    rootCategories,
    "pants",
    "pants",
    locale,
    "/categories/pants"
  )

  const dtfChildren: ManagedDtfNavigationItem[] = dedupeItems([
    {
      id: "gang-sheet-builder",
      name: "gangSheetBuilder",
      href: "/gang-sheet-builder",
      highlight: true,
      testId: "gang-sheet-builder-link",
      title: resolveItemTitle(
        { name: "gangSheetBuilder", href: "/gang-sheet-builder" },
        locale,
        mergedLabels
      ),
    },
    {
      id: "dtf-upload",
      name: "dtfUpload",
      href: "/dtf/upload",
      testId: "dtf-upload-link",
      title: resolveItemTitle(
        { name: "dtfUpload", href: "/dtf/upload" },
        locale,
        mergedLabels
      ),
    },
    {
      id: "dtf-custom",
      name: "dtfCustom",
      href: "/dtf/upload?mode=custom",
      testId: "dtf-custom-link",
      title: resolveItemTitle(
        { name: "dtfCustom", href: "/dtf/upload?mode=custom" },
        locale,
        mergedLabels
      ),
    },
    {
      id: "dtf-ready",
      name: "dtfReady",
      href: "/dtf/ready-transfers",
      testId: "dtf-ready-link",
      title: resolveItemTitle(
        { name: "dtfReady", href: "/dtf/ready-transfers" },
        locale,
        mergedLabels
      ),
    },
    {
      id: "dtf-wholesale",
      name: "dtfWholesale",
      href: "/dtf/wholesale",
      testId: "dtf-wholesale-link",
      title: resolveItemTitle(
        { name: "dtfWholesale", href: "/dtf/wholesale" },
        locale,
        mergedLabels
      ),
    },
  ])

  const textileMenuChildren: ManagedDtfNavigationItem[] = dedupeItems([
    shirtsLink,
    {
      id: "collections",
      name: "collectionsPlural",
      href: "/store",
      testId: "collections-link",
      title: resolveItemTitle(
        { name: "collectionsPlural", href: "/store" },
        locale,
        mergedLabels
      ),
    },
    {
      id: "dtf-studio",
      name: "dtfStudio",
      href: "/textiles#tshirt3d-experience",
      testId: "dtf-studio-link",
      title: resolveItemTitle(
        { name: "dtfStudio", href: "/textiles#tshirt3d-experience" },
        locale,
        mergedLabels
      ),
    },
  ])

  const homeItem: ManagedDtfNavigationItem = {
    id: "home",
    name: "home",
    href: "/",
    testId: "home-link",
    title: resolveItemTitle({ name: "home", href: "/" }, locale, mergedLabels),
  }

  const dtfParentTitle = resolveItemTitle(
    { name: "dtfPrint", href: "/dtf" },
    locale,
    mergedLabels
  )
  const textileParentTitle = resolveItemTitle(
    { name: "dtfTextiles", href: "/textiles" },
    locale,
    mergedLabels
  )

  const howToApplyItem: ManagedDtfNavigationItem = {
    id: "how-to-apply",
    name: "howToApply",
    href: "/how-to-apply",
    testId: "how-to-apply-link",
    title: resolveItemTitle(
      { name: "howToApply", href: "/how-to-apply" },
      locale,
      mergedLabels
    ),
  }

  const trackOrderItem: ManagedDtfNavigationItem = {
    id: "track-order",
    name: "trackOrder",
    href: "/order-tracking",
    testId: "track-order-link",
    title: resolveItemTitle(
      { name: "trackOrder", href: "/order-tracking" },
      locale,
      mergedLabels
    ),
  }

  const contactItem: ManagedDtfNavigationItem = {
    id: "contact",
    name: "contact",
    href: "/contact",
    testId: "contact-link",
    title: resolveItemTitle(
      { name: "contact", href: "/contact" },
      locale,
      mergedLabels
    ),
  }

  const extraAdminItems: ManagedDtfNavigationItem[] = customTopItems.map(
    (custom, idx) => ({
      id: `admin-custom-${idx}`,
      name: "shop" as TranslationKey,
      href: custom.href,
      title: locale === "en" ? custom.titleEn || custom.titleTr : custom.titleTr,
      external: /^https?:\/\//i.test(custom.href),
      testId: `admin-nav-${idx}-link`,
    })
  )

  const headerItems: ManagedDtfNavigationItem[] = dedupeItems([
    homeItem,
    {
      id: "dtf-print",
      name: "dtfPrint",
      href: "/dtf",
      testId: "dtf-print-link",
      title: dtfParentTitle,
      children: dtfChildren,
    },
    {
      id: "textiles",
      name: "dtfTextiles",
      href: "/textiles",
      testId: "textiles-link",
      title: textileParentTitle,
      children: textileMenuChildren,
    },
    howToApplyItem,
    trackOrderItem,
    contactItem,
    ...extraAdminItems,
  ])

  const sideMenuSections: SideMenuSection[] = [
    {
      id: "dtf-print",
      title: dtfParentTitle,
      href: "/dtf",
      collapsible: true,
      defaultExpanded: true,
      items: dtfChildren,
    },
    {
      id: "textiles",
      title: textileParentTitle,
      href: "/textiles",
      collapsible: true,
      defaultExpanded: true,
      items: textileMenuChildren,
    },
    {
      id: "support",
      title: translate(locale, "support"),
      collapsible: false,
      defaultExpanded: true,
      items: dedupeItems([
        howToApplyItem,
        trackOrderItem,
        contactItem,
        ...extraAdminItems,
      ]),
    },
    {
      id: "account",
      title: translate(locale, "myAccount"),
      collapsible: false,
      defaultExpanded: true,
      items: [
        {
          id: "my-account",
          name: "myAccount",
          href: "/account",
          testId: "my-account-link",
          title: translate(locale, "myAccount"),
        },
        {
          id: "cart",
          name: "cart",
          href: "/cart",
          testId: "cart-link",
          title: translate(locale, "cart"),
        },
      ],
    },
  ]

  // Dynamic extra Medusa root categories (excluding internal/duplicate ones)
  const extraMedusaCategoryLinks = rootCategories
    .filter(
      (c) =>
        c.handle &&
        !["shirts", "sweatshirts", "pants", "merch"].includes(
          c.handle.toLowerCase()
        )
    )
    .slice(0, 2)
    .map((c) => ({
      id: `cat-${c.handle}`,
      title: localizeCategoryName(c, locale),
      href: `/categories/${c.handle}`,
    }))

  const footerColumns: FooterColumnModel[] = [
    {
      id: "footer-dtf",
      title: dtfParentTitle,
      links: dtfChildren.map((item) => ({
        id: item.id,
        title: item.title || translate(locale, item.name),
        href: item.href,
      })),
    },
    {
      id: "footer-textiles",
      title: textileParentTitle,
      links: dedupeItems([
        { id: shirtsLink.id, title: shirtsLink.title, href: shirtsLink.href },
        {
          id: sweatshirtsLink.id,
          title: sweatshirtsLink.title,
          href: sweatshirtsLink.href,
        },
        { id: pantsLink.id, title: pantsLink.title, href: pantsLink.href },
        ...extraMedusaCategoryLinks,
        {
          id: "footer-collections",
          title: resolveItemTitle(
            { name: "collectionsPlural", href: "/store" },
            locale,
            mergedLabels
          ),
          href: "/store",
        },
        {
          id: "footer-studio",
          title: resolveItemTitle(
            { name: "dtfStudio", href: "/textiles#tshirt3d-experience" },
            locale,
            mergedLabels
          ),
          href: "/textiles#tshirt3d-experience",
        },
      ]),
    },
    {
      id: "footer-care",
      title: translate(locale, "customerCare"),
      links: dedupeItems([
        {
          id: "care-tracking",
          title: trackOrderItem.title || translate(locale, "trackOrder"),
          href: "/order-tracking",
        },
        {
          id: "care-apply",
          title: resolveItemTitle(
            { name: "applicationGuide", href: "/how-to-apply" },
            locale,
            mergedLabels
          ),
          href: "/how-to-apply",
        },
        {
          id: "care-shipping",
          title: resolveItemTitle(
            { name: "shipping", href: "/shipping" },
            locale,
            mergedLabels
          ),
          href: "/shipping",
        },
        {
          id: "care-returns",
          title: resolveItemTitle(
            { name: "returns", href: "/returns" },
            locale,
            mergedLabels
          ),
          href: "/returns",
        },
        {
          id: "care-contact",
          title: contactItem.title || translate(locale, "contact"),
          href: "/contact",
        },
        {
          id: "care-account",
          title: translate(locale, "myAccount"),
          href: "/account",
        },
      ]),
    },
    {
      id: "footer-legal",
      title: translate(locale, "legal"),
      links: dedupeItems([
        {
          id: "legal-terms",
          title: resolveItemTitle(
            { name: "termsOfSale", href: "/terms" },
            locale,
            mergedLabels
          ),
          href: "/terms",
        },
        {
          id: "legal-privacy",
          title: resolveItemTitle(
            { name: "privacyPolicy", href: "/privacy" },
            locale,
            mergedLabels
          ),
          href: "/privacy",
        },
      ]),
    },
  ]

  const year = new Date().getFullYear()
  const footerBrand = isUs && locale === "en"
    ? {
        name: "Nizamlar Baskı",
        subtitle: translate(locale, "footerStudioSubtitle"),
        description: `${translate(locale, "footerDtfDescription")} ${translate(locale, "transferOnly")}`,
        bottomCopyright: `© ${year} Nizamlar Baskı (USD)`,
        bottomNote: translate(locale, "transferOnly"),
      }
    : {
        name: "Nizamlar Baskı",
        subtitle: translate(locale, "footerStudioSubtitle"),
        description:
          locale === "tr" && typeof siteSettings?.tagline === "string" && siteSettings.tagline.trim()
            ? siteSettings.tagline.trim()
            : translate(locale, "footerDtfDescription"),
        bottomCopyright: `© ${year} Nizamlar Baskı. ${translate(locale, "copyright")}`,
        bottomNote: translate(locale, "footerDtfDescription"),
      }

  return {
    headerItems,
    sideMenuHome: homeItem,
    sideMenuSections,
    corporateLink: {
      title: translate(locale, "corporateWebsite"),
      href: CORPORATE_WEB_URL,
      external: true,
    },
    footerBrand,
    footerColumns,
  }
}
