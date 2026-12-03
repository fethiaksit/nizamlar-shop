import { createCanvas } from "@napi-rs/canvas"
import sharp from "sharp"
import { MedusaError } from "@medusajs/framework/utils"

const MAX_FILE_BYTES = 25 * 1024 * 1024
const MAX_PDF_PAGES = 50
const MAX_TEXTURE_EDGE = 2048
const MAX_SOURCE_EDGE = 16_384
const MAX_SOURCE_PIXELS = 60_000_000

export type GalleryCrop = { x: number; y: number; width: number; height: number }

export type ProcessGalleryArtworkInput = {
  buffer: Buffer
  fileName: string
  mimeType: string
  pdfPage?: number
  crop?: GalleryCrop
}

export type ProcessedGalleryArtwork = {
  texture: Buffer
  mimeType: "image/webp"
  pageCount: number
  pdfPage: number
  width: number
  height: number
}

const allowedTypes = new Set([
  "application/pdf",
  "image/png",
  "image/webp",
  "image/svg+xml",
])

function validateCrop(crop?: GalleryCrop) {
  if (!crop) return
  const values = [crop.x, crop.y, crop.width, crop.height]
  if (values.some((value) => !Number.isFinite(value)) || crop.x < 0 || crop.y < 0 || crop.width <= 0 || crop.height <= 0 || crop.x + crop.width > 1 || crop.y + crop.height > 1) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Crop values must be normalized between 0 and 1")
  }
}

async function renderPdf(buffer: Buffer, pdfPage: number) {
  const importEsm = new Function("specifier", "return import(specifier)") as (
    specifier: string,
  ) => Promise<any>
  const pdfjs = await importEsm("pdfjs-dist/legacy/build/pdf.mjs")
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) })
  const document: any = await loadingTask.promise
  try {
    if (document.numPages < 1 || document.numPages > MAX_PDF_PAGES) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `PDF page count must be between 1 and ${MAX_PDF_PAGES}`)
    }
    if (!Number.isInteger(pdfPage) || pdfPage < 1 || pdfPage > document.numPages) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `PDF page ${pdfPage} is outside the available page range`)
    }
    const page = await document.getPage(pdfPage)
    const base = page.getViewport({ scale: 1 })
    const scale = Math.min(MAX_TEXTURE_EDGE / base.width, MAX_TEXTURE_EDGE / base.height, 3)
    const viewport = page.getViewport({ scale })
    const canvas = createCanvas(Math.max(1, Math.ceil(viewport.width)), Math.max(1, Math.ceil(viewport.height)))
    await page.render({ canvas: canvas as any, canvasContext: canvas.getContext("2d") as any, viewport }).promise
    return { source: canvas.toBuffer("image/png"), pageCount: document.numPages }
  } finally {
    if (typeof document.destroy === "function") {
      await document.destroy()
    } else if (typeof loadingTask.destroy === "function") {
      await loadingTask.destroy()
    }
  }
}

export async function processGalleryArtwork(input: ProcessGalleryArtworkInput): Promise<ProcessedGalleryArtwork> {
  if (!allowedTypes.has(input.mimeType)) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Unsupported artwork file type")
  if (!input.buffer.length || input.buffer.length > MAX_FILE_BYTES) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Artwork must not exceed the 25 MB limit")
  validateCrop(input.crop)

  const selectedPage = input.mimeType === "application/pdf" ? input.pdfPage || 1 : 1
  const rendered = input.mimeType === "application/pdf"
    ? await renderPdf(input.buffer, selectedPage)
    : { source: input.buffer, pageCount: 1 }

  let image = sharp(rendered.source, { limitInputPixels: MAX_SOURCE_PIXELS, density: 300 })
  const sourceMetadata = await image.metadata()
  if (!sourceMetadata.width || !sourceMetadata.height || sourceMetadata.width > MAX_SOURCE_EDGE || sourceMetadata.height > MAX_SOURCE_EDGE) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `Artwork dimensions must not exceed ${MAX_SOURCE_EDGE} pixels per edge`)
  }

  if (input.crop) {
    const left = Math.floor(sourceMetadata.width * input.crop.x)
    const top = Math.floor(sourceMetadata.height * input.crop.y)
    const width = Math.max(1, Math.round(sourceMetadata.width * input.crop.width))
    const height = Math.max(1, Math.round(sourceMetadata.height * input.crop.height))
    image = image.extract({ left, top, width: Math.min(width, sourceMetadata.width - left), height: Math.min(height, sourceMetadata.height - top) })
  }

  const texture = await image
    .resize({ width: MAX_TEXTURE_EDGE, height: MAX_TEXTURE_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 92, alphaQuality: 100, smartSubsample: true })
    .toBuffer()
  const metadata = await sharp(texture).metadata()
  return {
    texture,
    mimeType: "image/webp",
    pageCount: rendered.pageCount,
    pdfPage: selectedPage,
    width: metadata.width!,
    height: metadata.height!,
  }
}
