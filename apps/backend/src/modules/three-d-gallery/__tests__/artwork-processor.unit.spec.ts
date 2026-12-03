import { PDFDocument, rgb } from "pdf-lib"
import sharp from "sharp"
import { processGalleryArtwork } from "../artwork-processor"

async function twoPagePdf() {
  const pdf = await PDFDocument.create()
  const first = pdf.addPage([300, 200])
  first.drawRectangle({ x: 25, y: 25, width: 100, height: 100, color: rgb(1, 0, 0) })
  const second = pdf.addPage([200, 300])
  second.drawRectangle({ x: 40, y: 60, width: 100, height: 180, color: rgb(0, 0, 1) })
  return Buffer.from(await pdf.save())
}

describe("3D gallery artwork processor", () => {
  it("renders a selected PDF page and reports the page count", async () => {
    const result = await processGalleryArtwork({
      buffer: await twoPagePdf(),
      fileName: "collection.pdf",
      mimeType: "application/pdf",
      pdfPage: 2,
    })
    expect(result).toMatchObject({ pageCount: 2, pdfPage: 2, mimeType: "image/webp" })
    const metadata = await sharp(result.texture).metadata()
    expect(metadata.width).toBeLessThanOrEqual(2048)
    expect(metadata.height).toBeGreaterThan(metadata.width!)
  })

  it("preserves raster aspect ratio and transparency", async () => {
    const source = await sharp({
      create: { width: 800, height: 400, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 0 } },
    }).png().toBuffer()
    const result = await processGalleryArtwork({ buffer: source, fileName: "art.png", mimeType: "image/png" })
    const metadata = await sharp(result.texture).metadata()
    expect(metadata.width! / metadata.height!).toBeCloseTo(2, 2)
    expect(metadata.hasAlpha).toBe(true)
  })

  it("rejects invalid pages, unsupported types and oversized files", async () => {
    const pdf = await twoPagePdf()
    await expect(processGalleryArtwork({ buffer: pdf, fileName: "x.pdf", mimeType: "application/pdf", pdfPage: 3 })).rejects.toThrow(/page/i)
    await expect(processGalleryArtwork({ buffer: Buffer.from("x"), fileName: "x.exe", mimeType: "application/octet-stream" })).rejects.toThrow(/type/i)
    await expect(processGalleryArtwork({ buffer: Buffer.alloc(25 * 1024 * 1024 + 1), fileName: "x.png", mimeType: "image/png" })).rejects.toThrow(/25 MB/i)
  })
})
