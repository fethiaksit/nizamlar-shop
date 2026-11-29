import { MedusaError } from "@medusajs/framework/utils"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import sharp from "sharp"
import * as tar from "tar"
import type { GangSheetItemPlacement } from "./gang-sheet-layout"

const MAX_PIXELS = 60_000_000
const STRIP_HEIGHT = 2048

type Original = {
  artworkId: string
  buffer: Buffer
  metadata: { mimeType: string; pixelWidth: number; pixelHeight: number }
}
type RenderInput = {
  items: GangSheetItemPlacement[]
  originals: Original[]
  sheetWidthIn: number
  sheetLengthIn: number
  targetDpi: number
  outputDirectory: string
}

function positive(value: number) {
  if (!Number.isFinite(value) || value <= 0) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Invalid render dimension")
  return value
}
function pixelDimension(value: number) {
  const rounded = Math.round(positive(value))
  if (!Number.isSafeInteger(rounded) || rounded < 1 || rounded > 1_000_000) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Render pixel dimension is outside supported bounds")
  }
  return rounded
}

/** Render at most one bounded artwork and one transparent strip at a time. */
export async function renderGangSheetSegments(input: RenderInput): Promise<{
  archivePath: string; segmentCount: number; pixelWidth: number; pixelHeight: number
}> {
  const { items, originals, sheetWidthIn, sheetLengthIn, outputDirectory } = input
  const targetDpi = positive(input.targetDpi)
  const pixelWidth = pixelDimension(positive(sheetWidthIn) * targetDpi)
  const pixelHeight = pixelDimension(positive(sheetLengthIn) * targetDpi)
  if (pixelWidth * Math.min(STRIP_HEIGHT, pixelHeight) > MAX_PIXELS) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Render strip exceeds the 60 million pixel resource limit")
  }
  const segmentCount = Math.ceil(pixelHeight / STRIP_HEIGHT)
  if (segmentCount > 4096 || items.length > 2000) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Render exceeds supported resource bounds")
  const sources = new Map(originals.map(original => [original.artworkId, original]))
  const plans = items.map((item, index) => {
    const original = sources.get(item.artworkId)
    if (!original) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Missing original artwork")
    const width = pixelDimension(positive(item.widthIn) * targetDpi)
    const height = pixelDimension(positive(item.heightIn) * targetDpi)
    positive(original.metadata.pixelWidth)
    positive(original.metadata.pixelHeight)
    if (![item.xIn, item.yIn, item.rotationDeg].every(Number.isFinite)) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Invalid placement dimension")
    const angle = ((item.rotationDeg % 360) + 360) % 360
    const radians = angle * Math.PI / 180
    const boundWidth = Math.ceil(width * Math.abs(Math.cos(radians)) + height * Math.abs(Math.sin(radians)))
    const boundHeight = Math.ceil(height * Math.abs(Math.cos(radians)) + width * Math.abs(Math.sin(radians)))
    if (width * height > MAX_PIXELS || boundWidth * boundHeight > MAX_PIXELS || original.metadata.pixelWidth * original.metadata.pixelHeight > MAX_PIXELS) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Single artwork transformation exceeds the 60 million pixel resource limit")
    }
    return { item, original, width, height, angle, index }
  })
  await mkdir(outputDirectory, { recursive: true })
  const temporary = await mkdtemp(join(outputDirectory, ".render-"))
  try {
    const rendered: { path: string; left: number; top: number; width: number; height: number; item: GangSheetItemPlacement; original: Original }[] = []
    for (const plan of plans) {
      const { item, original, width, height, angle, index } = plan
      const isVector = original.metadata.mimeType === "image/svg+xml"
      // SVG density is chosen before decoding; raster DPI remains source-dependent.
      const density = isVector ? Math.max(72, Math.ceil(72 * Math.max(width / original.metadata.pixelWidth, height / original.metadata.pixelHeight))) : undefined
      if (density && density > 100000) throw new MedusaError(MedusaError.Types.INVALID_DATA, "SVG density exceeds supported resource bounds")
      const resized = await sharp(original.buffer, { limitInputPixels: MAX_PIXELS, ...(density ? { density } : {}) })
        .resize(width, height, { fit: "fill" }).ensureAlpha().png().toBuffer()
      const path = join(temporary, `artwork-${index}.png`)
      const info = await sharp(resized).rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(path)
      const left = Math.round((item.xIn + item.widthIn / 2) * targetDpi - info.width / 2)
      const top = Math.round((item.yIn + item.heightIn / 2) * targetDpi - info.height / 2)
      if (left < 0 || top < 0 || left + info.width > pixelWidth || top + info.height > pixelHeight) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Rendered artwork exceeds sheet pixel bounds")
      rendered.push({ path, left, top, width: info.width, height: info.height, item, original })
    }
    const segments: { fileName: string; xPx: number; yPx: number; widthPx: number; heightPx: number }[] = []
    for (let index = 0; index < segmentCount; index++) {
      const yPx = index * STRIP_HEIGHT
      const heightPx = Math.min(STRIP_HEIGHT, pixelHeight - yPx)
      let strip = await sharp({ create: { width: pixelWidth, height: heightPx, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer()
      for (const artwork of rendered) {
        const top = Math.max(yPx, artwork.top)
        const bottom = Math.min(yPx + heightPx, artwork.top + artwork.height)
        if (bottom <= top) continue
        const crop = await sharp(artwork.path).extract({ left: 0, top: top - artwork.top, width: artwork.width, height: bottom - top }).png().toBuffer()
        strip = await sharp(strip).composite([{ input: crop, left: artwork.left, top: top - yPx }]).png().toBuffer()
      }
      const fileName = `segment-${String(index + 1).padStart(5, "0")}.png`
      await sharp(strip).withMetadata({ density: targetDpi }).png().toFile(join(outputDirectory, fileName))
      segments.push({ fileName, xPx: 0, yPx, widthPx: pixelWidth, heightPx })
    }
    const manifest = {
      version: 1, targetDpi, pixelWidth, pixelHeight, sheetWidthIn, sheetLengthIn,
      coordinateSystem: "top-left; integer pixels; rotation clockwise around artwork center",
      rounding: "sheet and artwork dimensions and final centered placement rounded to nearest pixel",
      segments,
      items: rendered.map(({ item, original, left, top, width, height }) => ({
        id: item.id, artworkId: item.artworkId, xPx: left, yPx: top, widthPx: width, heightPx: height,
        widthIn: item.widthIn, heightIn: item.heightIn, rotationDeg: item.rotationDeg,
        sourcePixelWidth: original.metadata.pixelWidth, sourcePixelHeight: original.metadata.pixelHeight,
        effectiveDpi: original.metadata.mimeType === "image/svg+xml" ? null : Math.min(original.metadata.pixelWidth / item.widthIn, original.metadata.pixelHeight / item.heightIn),
        sourceKind: original.metadata.mimeType === "image/svg+xml" ? "vector" : "raster",
      })),
    }
    await writeFile(join(outputDirectory, "manifest.json"), JSON.stringify(manifest, null, 2))
    const archivePath = join(outputDirectory, "production-segments.tar.gz")
    await tar.c({ gzip: true, file: archivePath, cwd: outputDirectory, portable: true }, ["manifest.json", ...segments.map(segment => segment.fileName)])
    return { archivePath, segmentCount, pixelWidth, pixelHeight }
  } finally {
    await rm(temporary, { recursive: true, force: true })
  }
}
