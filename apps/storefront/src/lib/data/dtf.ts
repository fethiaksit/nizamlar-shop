import { authenticatedDtfFetch as fetchDtfAction } from "./dtf-actions"

async function authenticatedDtfFetch<T>(path: Parameters<typeof fetchDtfAction>[0], options: Parameters<typeof fetchDtfAction>[1]): Promise<T> {
  const result = await fetchDtfAction<T>(path, options)
  if (!result.ok) throw new Error(result.message)
  return result.data
}

export const DTF_GARMENT_DISCLAIMER =
  "DTF transfer only. Garment not included."

export type DtfProductType =
  | "ready_to_press"
  | "custom_dtf"
  | "gang_sheet"
  | "dtf_bundle"

export type DtfDimensionUnit = "in" | "cm"

export interface DtfGangSheetLengthTier {
  length_in: number
  price_cents: number
  label?: string
}

export interface DtfQuantityTier {
  min_qty: number
  discount_pct: number
}

export interface DtfPricingRule {
  code: string
  currency_code: "USD" | "TRY"
  rate_per_sq_inch_cents: number
  min_transfer_unit_cents: number
  min_order_cents: number
  gang_sheet_width_in: number
  max_print_width_in: number
  max_print_height_in: number
  min_dimension_in: number
  min_margin_in: number
  min_gap_in: number
  target_dpi: number
  min_acceptable_dpi: number
  printer_rip_verified: boolean
  gang_sheet_lengths: DtfGangSheetLengthTier[]
  quantity_tiers: DtfQuantityTier[]
  meter_tiers?: { min_meters: number; price_per_meter_cents: number }[]
}

export interface DtfProductSpec {
  id: string
  handle: string
  product_type: DtfProductType
  title_en: string
  title_tr?: string | null
  description_en: string
  description_tr?: string | null
  garment_included: false
  home_iron_supported: boolean
  home_iron_verified: boolean
  heat_press_supported: boolean
  application_approved: boolean
  base_price_cents: number
  presets_json: Record<string, unknown>
  application_instructions_json: Record<string, unknown>
}

export interface DtfVerifiedQuote {
  ruleCode: string
  productType: DtfProductType
  currencyCode: "USD" | "TRY"
  garmentIncluded: false
  disclaimer: string
  dimensions: {
    unit: DtfDimensionUnit
    widthIn: number
    heightIn: number
    widthCm: number
    heightCm: number
    areaSqIn: number
    areaSqCm: number
  }
  quantity: number
  baseUnitCents: number
  discountPercent: number
  discountedUnitCents: number
  subtotalCents: number
  minimumOrderCents: number
  minimumOrderMet: boolean
  minimumOrderShortfallCents: number
  effectiveOrderTotalCents: number
  unitPriceFormatted: string
  subtotalFormatted: string
  printerRipVerified: boolean
  isServerVerified: true
}

export interface DtfCatalogResponse {
  disclaimer: string
  garmentIncluded: false
  currencyCode: "USD" | "TRY"
  shopifyEnabled: boolean
  pricingRule: DtfPricingRule | null
  products: DtfProductSpec[]
}

export async function fetchDtfCatalog(countryCode = "us"): Promise<DtfCatalogResponse | null> {
  try {
    return await authenticatedDtfFetch<DtfCatalogResponse>("/store/dtf/catalog", {
      method: "GET",
      query: { countryCode },
    })
  } catch {
    return null
  }
}

export async function requestServerDtfQuote(input: {
  countryCode?: string
  productType: DtfProductType
  productHandle?: string
  unit: DtfDimensionUnit
  width: number
  height: number
  quantity: number
  filmLengthIn?: number
  bundleCode?: string
  presetCode?: string
}): Promise<{ quote: DtfVerifiedQuote; quoteSignature: string }> {
  return authenticatedDtfFetch<{ quote: DtfVerifiedQuote; quoteSignature: string }>(
    "/store/dtf/quote",
    {
      method: "POST",
      body: input,
    }
  )
}

export interface DtfSavedDesignAssetResponse {
  designAsset: {
    id: string
    product_handle: string | null
    product_type: DtfProductType
    unit_system: DtfDimensionUnit
    width_in: number
    height_in: number
    width_cm: number
    height_cm: number
    quantity: number
    pixel_width: number
    pixel_height: number
    effective_dpi: number
    has_transparency: boolean
    file_mime_type: string
    original_file_name: string
    preview_garment_color: string | null
    has_separate_production_file: boolean
    has_mockup_preview: boolean
    status: string
  }
  quote: DtfVerifiedQuote
  quoteSignature: string
  mockupUrl: string | null
  resolutionReport: {
    sourcePixelWidth: number
    sourcePixelHeight: number
    productionPixelWidth: number
    productionPixelHeight: number
    effectiveDpi: number
    targetDpi: number
    minAcceptableDpi: number
    meetsTarget300Dpi: boolean
    meetsMinimum150Dpi: boolean
    sourceHasTransparency: boolean
    productionHasTransparency: boolean
  }
}

export async function saveDtfDesignAsset(input: {
  countryCode?: string
  productHandle?: string
  productType?: DtfProductType
  unit: DtfDimensionUnit
  width: number
  height: number
  quantity: number
  filmLengthIn?: number
  originalFileName: string
  originalFileMimeType: string
  originalFileBase64: string
  productionPrintPngBase64: string
  mockupPreviewPngBase64?: string
  previewGarmentColor?: string
  placement?: Record<string, unknown>
  layoutState?: Record<string, unknown>
  allowLowDpi?: boolean
}): Promise<DtfSavedDesignAssetResponse> {
  return authenticatedDtfFetch<DtfSavedDesignAssetResponse>("/store/dtf/designs", {
    method: "POST",
    body: {
      productType: input.productType || "custom_dtf",
      ...input,
    },
  })
}

export interface GangSheetServerItemInput {
  id: string
  artworkId: string
  fileName: string
  mimeType: string
  pixelWidth: number
  pixelHeight: number
  xIn: number
  yIn: number
  widthIn: number
  heightIn: number
  rotationDeg: number
}

export interface SavedGangSheetResponse {
  designAsset: {
    id: string
    product_handle: string | null
    product_type: "gang_sheet"
    width_in: number
    height_in: number
    quantity: number
    pixel_width: number
    pixel_height: number
    effective_dpi: number
    has_transparency: boolean
    item_count: number
    printer_rip_verified: boolean
    status: string
  }
  quote: DtfVerifiedQuote
  quoteSignature: string
}

export async function saveDtfGangSheet(input: {
  originals: { artworkId: string; fileName: string; mimeType: string; fileBase64: string }[]
  countryCode?: string
  productHandle?: string
  sheetWidthIn?: number
  sheetLengthIn: number
  quantity: number
  items: GangSheetServerItemInput[]
  renderMode?: "client_png" | "server_segmented"
  productionPrintPngBase64?: string
  previewGarmentColor?: string
  allowLowDpi?: boolean
}): Promise<SavedGangSheetResponse> {
  return authenticatedDtfFetch<SavedGangSheetResponse>("/store/dtf/gang-sheets", {
    method: "POST",
    body: input,
  })
}

export function resolveProductDtfType(
  product?: {
    handle?: string | null
    metadata?: Record<string, unknown> | null
  } | null,
  _countryCode?: string
): DtfProductType | null {
  const explicit = product?.metadata?.dtf_product_type
  if (
    explicit === "ready_to_press" ||
    explicit === "custom_dtf" ||
    explicit === "gang_sheet" ||
    explicit === "dtf_bundle"
  ) {
    return explicit
  }
  const handle = (product?.handle || "").toLowerCase()
  if (handle.includes("gang-sheet")) return "gang_sheet"
  if (handle.includes("dtf-bundle") || handle.includes("transfer-bundle")) {
    return "dtf_bundle"
  }
  if (handle.includes("ready-to-press")) return "ready_to_press"
  if (handle.includes("custom-dtf")) return "custom_dtf"
  return null
}
