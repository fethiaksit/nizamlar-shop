import { MedusaError } from "@medusajs/framework/utils"
import { inspectArtworkBuffer } from "./pricing"
export interface GangSheetOriginal { artworkId: string; fileName: string; mimeType: string; fileBase64: string }
export function verifyGangSheetOriginals(originals: GangSheetOriginal[], items: { artworkId: string; pixelWidth: number; pixelHeight: number; mimeType: string }[]) {
  const decoded = originals.map((original) => {
    const buffer = Buffer.from(original.fileBase64.replace(/^data:[^;]+;base64,/, ""), "base64")
    const metadata = inspectArtworkBuffer(buffer, original.mimeType)
    if (metadata.pixelWidth * metadata.pixelHeight > 60_000_000) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Artwork exceeds safe pixel count")
    return { ...original, fileBase64: undefined, buffer, metadata }
  })
  const sources = new Map(decoded.map((source) => [source.artworkId, source]))
  if (sources.size !== decoded.length) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Duplicate artwork source IDs")
  for (const item of items) {
    const source = sources.get(item.artworkId)
    if (!source || (source.metadata.mimeType !== "image/svg+xml" && (source.metadata.pixelWidth !== item.pixelWidth || source.metadata.pixelHeight !== item.pixelHeight))) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Artwork source does not match placement pixel dimensions")
    }
  }
  return decoded
}
