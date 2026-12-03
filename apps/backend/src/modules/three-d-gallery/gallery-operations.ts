import { randomUUID } from "node:crypto"
import { Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { THREE_D_GALLERY_MODULE } from "."
import type ThreeDGalleryModuleService from "./service"
import { processGalleryArtwork, type GalleryCrop } from "./artwork-processor"

type FileService = {
  createFiles(input: { filename: string; mimeType: string; content: string; access: "private" | "public" } | Array<{ filename: string; mimeType: string; content: string; access: "private" | "public" }>): Promise<any>
  getAsBuffer(id: string): Promise<Buffer>
  deleteFiles(ids: string | string[]): Promise<void>
}

const unwrapFile = (value: any) => Array.isArray(value) ? value[0] : value
const base64Only = (value: string) => value.replace(/^data:[^;]+;base64,/, "")

export async function createGalleryDesign(scope: MedusaContainer, input: any) {
  const fileService = scope.resolve<FileService>(Modules.FILE)
  const gallery = scope.resolve<ThreeDGalleryModuleService>(THREE_D_GALLERY_MODULE)
  const original = Buffer.from(base64Only(input.base64Data), "base64")
  const processed = await processGalleryArtwork({ buffer: original, fileName: input.fileName, mimeType: input.mimeType, pdfPage: input.pdfPage, crop: input.crop })
  const token = randomUUID()
  const originalFile = unwrapFile(await fileService.createFiles({ filename: `3d-gallery/originals/${token}-${input.fileName}`, mimeType: input.mimeType, content: original.toString("base64"), access: "private" }))
  let textureFile: any
  try {
    textureFile = unwrapFile(await fileService.createFiles({ filename: `3d-gallery/textures/${token}.webp`, mimeType: "image/webp", content: processed.texture.toString("base64"), access: "public" }))
    return await gallery.createThreeDGalleryDesigns({
      title: input.title,
      original_file_id: originalFile.id,
      original_file_name: input.fileName,
      original_mime_type: input.mimeType,
      texture_file_id: textureFile.id,
      texture_url: textureFile.url,
      preview_image_url: textureFile.url,
      pdf_page: processed.pdfPage,
      pdf_page_count: processed.pageCount,
      garment_model: input.garmentModel,
      garment_color: input.garmentColor,
      print_side: input.printSide,
      print_position_x: input.printPositionX,
      print_position_y: input.printPositionY,
      print_scale: input.printScale,
      print_rotation: input.printRotation,
      crop_json: input.crop || null,
      sort_order: input.sortOrder,
      is_published: input.isPublished,
    })
  } catch (error) {
    await fileService.deleteFiles([originalFile.id, textureFile?.id].filter(Boolean)).catch(() => undefined)
    throw error
  }
}

export async function updateGalleryDesign(scope: MedusaContainer, id: string, input: any) {
  const fileService = scope.resolve<FileService>(Modules.FILE)
  const gallery = scope.resolve<ThreeDGalleryModuleService>(THREE_D_GALLERY_MODULE)
  const current = await gallery.retrieveThreeDGalleryDesign(id)
  let texture = { id: current.texture_file_id, url: current.texture_url }
  let pageCount = current.pdf_page_count
  if (input.pdfPage !== undefined || input.crop !== undefined) {
    const original = await fileService.getAsBuffer(current.original_file_id)
    const processed = await processGalleryArtwork({ buffer: original, fileName: current.original_file_name, mimeType: current.original_mime_type, pdfPage: input.pdfPage ?? current.pdf_page, crop: input.crop ?? current.crop_json as GalleryCrop | undefined })
    const created = unwrapFile(await fileService.createFiles({ filename: `3d-gallery/textures/${randomUUID()}.webp`, mimeType: "image/webp", content: processed.texture.toString("base64"), access: "public" }))
    texture = created
    pageCount = processed.pageCount
  }
  const updated = await gallery.updateThreeDGalleryDesigns({
    id,
    ...(input.title !== undefined && { title: input.title }),
    ...(input.pdfPage !== undefined && { pdf_page: input.pdfPage }),
    ...(input.crop !== undefined && { crop_json: input.crop }),
    ...(input.garmentModel !== undefined && { garment_model: input.garmentModel }),
    ...(input.garmentColor !== undefined && { garment_color: input.garmentColor }),
    ...(input.printSide !== undefined && { print_side: input.printSide }),
    ...(input.printPositionX !== undefined && { print_position_x: input.printPositionX }),
    ...(input.printPositionY !== undefined && { print_position_y: input.printPositionY }),
    ...(input.printScale !== undefined && { print_scale: input.printScale }),
    ...(input.printRotation !== undefined && { print_rotation: input.printRotation }),
    ...(input.sortOrder !== undefined && { sort_order: input.sortOrder }),
    ...(input.isPublished !== undefined && { is_published: input.isPublished }),
    texture_file_id: texture.id,
    texture_url: texture.url,
    preview_image_url: texture.url,
    pdf_page_count: pageCount,
  })
  if (texture.id !== current.texture_file_id) await fileService.deleteFiles(current.texture_file_id).catch(() => undefined)
  return updated
}

