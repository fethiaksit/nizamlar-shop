import { renderGangSheetSegments } from "../../modules/dtf_commerce/segmented-render"
import { verifyGangSheetOriginals, type GangSheetOriginal } from "../../modules/dtf_commerce/gang-sheet-originals"
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { MedusaError } from "@medusajs/framework/utils"
import { DTF_COMMERCE_MODULE } from "../../modules/dtf_commerce"
import type DtfCommerceModuleService from "../../modules/dtf_commerce/service"
import { loadRegionalDtfRule, resolveDtfCurrency } from "../../modules/dtf_commerce/regional-pricing"
import {
  validateGangSheetLayout,
  type GangSheetItemPlacement,
} from "../../modules/dtf_commerce/gang-sheet-layout"
import {
  calculateDtfTransferQuote,
  inspectArtworkBuffer,
  signDtfQuote,
} from "../../modules/dtf_commerce/pricing"

export interface SaveDtfGangSheetWorkflowInput {
  originals: GangSheetOriginal[]
  customerId?: string
  countryCode?: string
  productHandle?: string
  sheetWidthIn?: number
  sheetLengthIn: number
  quantity: number
  items: GangSheetItemPlacement[]
  renderMode?: "client_png" | "server_segmented"
  productionPrintPngBase64?: string
  previewGarmentColor?: string
  allowLowDpi?: boolean
}

interface GangSheetCompensation {
  assetId?: string
  writtenPaths: string[]
}

const saveDtfGangSheetStep = createStep(
  "save-dtf-gang-sheet",
  async (input: SaveDtfGangSheetWorkflowInput, { container }) => {
    const dtfService = container.resolve<DtfCommerceModuleService>(
      DTF_COMMERCE_MODULE
    )

    const rule = await loadRegionalDtfRule(dtfService, resolveDtfCurrency(input.countryCode), input.customerId)

    const originals = verifyGangSheetOriginals(input.originals, input.items)
    const sheetWidthIn = input.sheetWidthIn || rule.gang_sheet_width_in
    if (Math.abs(sheetWidthIn - rule.gang_sheet_width_in) > 0.05) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Gang sheet roll width must match configured ${rule.gang_sheet_width_in}" width`
      )
    }

    const validationReport = validateGangSheetLayout(input.items, {
      sheetWidthIn,
      sheetLengthIn: input.sheetLengthIn,
      minMarginIn: rule.min_margin_in,
      minGapIn: rule.min_gap_in,
      minAcceptableDpi: rule.min_acceptable_dpi,
      targetDpi: rule.target_dpi,
    })

    if (validationReport.outOfBoundsIds.length > 0) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Gang sheet contains ${validationReport.outOfBoundsIds.length} item(s) outside roll bounds (${sheetWidthIn}" x ${input.sheetLengthIn}")`
      )
    }

    if (validationReport.marginViolationIds.length > 0) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Gang sheet contains ${validationReport.marginViolationIds.length} item(s) violating ${rule.min_margin_in}" safe edge margin`
      )
    }

    if (validationReport.overlapIds.length > 0) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Gang sheet contains overlapping items (${validationReport.overlapPairs.length} collision(s))`
      )
    }

    if (validationReport.lowDpiIds.length > 0 && !input.allowLowDpi) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Gang sheet contains ${validationReport.lowDpiIds.length} item(s) below ${rule.min_acceptable_dpi} DPI minimum`
      )
    }

    const serverSegmented = input.renderMode === "server_segmented"
    const productionBuffer = serverSegmented ? null : Buffer.from((input.productionPrintPngBase64 || "").replace(/^data:[^;]+;base64,/, "").trim(), "base64")
    const productionMeta = productionBuffer ? inspectArtworkBuffer(productionBuffer, "image/png") : { pixelWidth: Math.round(sheetWidthIn * rule.target_dpi), pixelHeight: Math.round(input.sheetLengthIn * rule.target_dpi), hasTransparency: true }
    if (!productionMeta.hasTransparency) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Gang sheet production file must have a transparent background")

    const quote = calculateDtfTransferQuote(
      {
        productType: "gang_sheet",
        unit: "in",
        width: sheetWidthIn,
        height: input.sheetLengthIn,
        filmLengthIn: input.sheetLengthIn,
        quantity: input.quantity,
      },
      rule
    )

    const productionDpi = Math.min(productionMeta.pixelWidth / sheetWidthIn, productionMeta.pixelHeight / input.sheetLengthIn)
    if (productionDpi < rule.min_acceptable_dpi && !input.allowLowDpi) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Production PNG resolution is below the configured minimum DPI")
    const minEffectiveDpi = Math.floor(Math.min(productionDpi, ...validationReport.items.map((i) => i.effectiveDpi)))

    const fileToken = `gang_${crypto.randomBytes(12).toString("hex")}`
    const productionDir = path.resolve(
      process.cwd(),
      "private/uploads/dtf-production"
    )
    const layoutsDir = path.resolve(
      process.cwd(),
      "private/uploads/dtf-originals"
    )
    fs.mkdirSync(productionDir, { recursive: true })
    fs.mkdirSync(layoutsDir, { recursive: true })

    const layoutManifestPath = path.join(
      layoutsDir,
      `${fileToken}_gang_sheet_manifest.json`
    )
    let productionPath = path.join(
      productionDir,
      `${fileToken}_gang_sheet_transparent.png`
    )

    const writtenPaths: string[] = []
    try {
      const sourceManifest = originals.map((source, index) => {
        const ext = source.metadata.mimeType === "image/svg+xml" ? ".svg" : source.metadata.mimeType === "image/jpeg" ? ".jpg" : source.metadata.mimeType === "image/webp" ? ".webp" : ".png"
        const sourcePath = path.join(layoutsDir, `${fileToken}_source_${index}${ext}`)
        fs.writeFileSync(sourcePath, source.buffer)
        writtenPaths.push(sourcePath)
        return { artworkId: source.artworkId, fileName: source.fileName, path: sourcePath, ...source.metadata }
      })
      fs.writeFileSync(
        layoutManifestPath,
        JSON.stringify(
          {
            sheetWidthIn,
            sheetLengthIn: input.sheetLengthIn,
            originals: sourceManifest,
            items: input.items,
            validationReport,
          },
          null,
          2
        )
      )
      writtenPaths.push(layoutManifestPath)

      let segmentCount = 1
      if (serverSegmented) {
        const segmentDirectory = path.join(productionDir, `${fileToken}_segments`)
        writtenPaths.push(segmentDirectory)
        const rendered = await renderGangSheetSegments({ items: input.items, originals, sheetWidthIn, sheetLengthIn: input.sheetLengthIn, targetDpi: rule.target_dpi, outputDirectory: segmentDirectory })
        productionPath = rendered.archivePath
        segmentCount = rendered.segmentCount
      } else if (productionBuffer) {
        fs.writeFileSync(productionPath, productionBuffer)
        writtenPaths.push(productionPath)
      }

      const initialSig = signDtfQuote(quote)
      const created = await dtfService.createDtfDesignAssets({
        product_handle: input.productHandle || "dtf-gang-sheet",
        product_type: "gang_sheet",
        unit_system: "in",
        width_in: quote.dimensions.widthIn,
        height_in: quote.dimensions.heightIn,
        width_cm: quote.dimensions.widthCm,
        height_cm: quote.dimensions.heightCm,
        quantity: quote.quantity,
        pixel_width: productionMeta.pixelWidth,
        pixel_height: productionMeta.pixelHeight,
        effective_dpi: minEffectiveDpi,
        has_transparency: true,
        file_mime_type: serverSegmented ? "application/gzip" : "image/png",
        original_file_name: `gang-sheet-${sheetWidthIn}x${input.sheetLengthIn}in${serverSegmented ? ".tar.gz" : ".png"}`,
        preview_garment_color: input.previewGarmentColor || null,
        original_asset_path: layoutManifestPath,
        production_asset_path: productionPath,
        mockup_preview_path: null,
        placement_json: null,
        layout_state_json: {
          sheetWidthIn,
          sheetLengthIn: input.sheetLengthIn,
          itemCount: input.items.length,
          renderMode: serverSegmented ? "server_segmented" : "client_png",
          segmentCount,
          utilizationPercent: validationReport.utilizationPercent,
          printerRipVerified: rule.printer_rip_verified,
          items: input.items,
        },
        verified_quote_json: quote as unknown as Record<string, unknown>,
        quote_signature: initialSig,
        status: "quoted",
      })

      const boundSignature = signDtfQuote(quote, created.id)
      const updated = await dtfService.updateDtfDesignAssets({
        id: created.id,
        quote_signature: boundSignature,
      })

      return new StepResponse(
        {
          designAsset: {
            id: updated.id,
            product_handle: updated.product_handle,
            product_type: updated.product_type,
            unit_system: updated.unit_system,
            width_in: updated.width_in,
            height_in: updated.height_in,
            width_cm: updated.width_cm,
            height_cm: updated.height_cm,
            quantity: updated.quantity,
            pixel_width: updated.pixel_width,
            pixel_height: updated.pixel_height,
            effective_dpi: updated.effective_dpi,
            has_transparency: updated.has_transparency,
            item_count: input.items.length,
            printer_rip_verified: rule.printer_rip_verified,
            status: updated.status,
          },
          quote,
          quoteSignature: boundSignature,
          validationReport,
        },
        {
          assetId: updated.id,
          writtenPaths,
        } satisfies GangSheetCompensation
      )
    } catch (err) {
      for (const p of writtenPaths) {
        try {
          if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true })
        } catch {
          // Ignore cleanup failure
        }
      }
      throw err
    }
  },
  async (compensation: GangSheetCompensation | undefined, { container }) => {
    if (!compensation) return
    for (const p of compensation.writtenPaths) {
      try {
        if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true })
      } catch {
        // Ignore cleanup failure
      }
    }
    if (compensation.assetId) {
      const dtfService = container.resolve<DtfCommerceModuleService>(
        DTF_COMMERCE_MODULE
      )
      await dtfService.deleteDtfDesignAssets(compensation.assetId)
    }
  }
)

export const saveDtfGangSheetWorkflow = createWorkflow(
  "save-dtf-gang-sheet",
  function (input: SaveDtfGangSheetWorkflowInput) {
    const result = saveDtfGangSheetStep(input)
    return new WorkflowResponse(result)
  }
)
