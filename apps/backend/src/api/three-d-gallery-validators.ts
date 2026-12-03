import { z } from "@medusajs/framework/zod"

export const galleryCropSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().gt(0).max(1),
  height: z.number().gt(0).max(1),
}).refine((value) => value.x + value.width <= 1 && value.y + value.height <= 1, "Kırpma alanı görsel sınırları içinde olmalıdır")

export const gallerySettingsSchema = z.object({
  title: z.string().trim().min(1).max(160),
  pdfPage: z.number().int().min(1).max(50).default(1),
  crop: galleryCropSchema.optional(),
  garmentModel: z.enum(["tee", "crewneck", "sweater"]).default("tee"),
  garmentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#222325"),
  printSide: z.enum(["front", "back"]).default("front"),
  printPositionX: z.number().min(-1).max(1).default(0),
  printPositionY: z.number().min(-1).max(1).default(0),
  printScale: z.number().min(0.1).max(3).default(1),
  printRotation: z.number().min(-180).max(180).default(0),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isPublished: z.boolean().default(false),
})

export const createGalleryDesignSchema = gallerySettingsSchema.extend({
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.enum(["application/pdf", "image/png", "image/webp", "image/svg+xml"]),
  base64Data: z.string().min(1),
})

export const updateGalleryDesignSchema = gallerySettingsSchema.partial()
export const reorderGalleryDesignSchema = z.object({ ids: z.array(z.string().min(1)).max(500) })

export type CreateGalleryDesignBody = z.infer<typeof createGalleryDesignSchema>
export type UpdateGalleryDesignBody = z.infer<typeof updateGalleryDesignSchema>

