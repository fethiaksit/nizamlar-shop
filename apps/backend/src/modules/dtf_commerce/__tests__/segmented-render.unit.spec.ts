import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import sharp from "sharp"
import * as tar from "tar"
import { renderGangSheetSegments } from "../segmented-render"
import type { GangSheetItemPlacement } from "../gang-sheet-layout"
let directory: string
beforeEach(async () => { directory = await mkdtemp(join(tmpdir(), "dtf-render-")) })
afterEach(async () => { await rm(directory, { recursive: true, force: true }) })
const placement = (overrides: Partial<GangSheetItemPlacement> = {}): GangSheetItemPlacement => ({ id: "item", artworkId: "art", fileName: "../../customer.png", mimeType: "image/png", pixelWidth: 9999, pixelHeight: 9999, xIn: 1, yIn: 2047, widthIn: 2, heightIn: 2, rotationDeg: 0, ...overrides })
async function source() {
  return { artworkId: "art", buffer: await sharp(Buffer.from([255,0,0,255,0,255,0,255,0,0,255,255,0,0,0,0]), { raw: { width: 2, height: 2, channels: 4 } }).png().toBuffer(), metadata: { mimeType: "image/png", pixelWidth: 2, pixelHeight: 2 } }
}
it("archives transparent strips with continuous exact offsets and actual source DPI", async () => {
  const result = await renderGangSheetSegments({ items: [placement()], originals: [await source()], sheetWidthIn: 4, sheetLengthIn: 2050, targetDpi: 1, outputDirectory: directory })
  expect(result).toMatchObject({ segmentCount: 2, pixelWidth: 4, pixelHeight: 2050, archivePath: join(directory, "production-segments.tar.gz") })
  const files: string[] = []
  await tar.t({ file: result.archivePath, onReadEntry: entry => { files.push(entry.path) } })
  expect(files.sort()).toEqual(["manifest.json", "segment-00001.png", "segment-00002.png"])
  const manifest = JSON.parse(await readFile(join(directory, "manifest.json"), "utf8"))
  expect(manifest).toMatchObject({ targetDpi: 1, segments: [{ fileName: "segment-00001.png", xPx: 0, yPx: 0, widthPx: 4, heightPx: 2048 }, { fileName: "segment-00002.png", xPx: 0, yPx: 2048, widthPx: 4, heightPx: 2 }] })
  expect(manifest.items[0]).toMatchObject({ sourcePixelWidth: 2, sourcePixelHeight: 2, effectiveDpi: 1 })
  const first = await sharp(join(directory, "segment-00001.png")).raw().toBuffer()
  const second = await sharp(join(directory, "segment-00002.png")).raw().toBuffer()
  expect([...first.subarray((2047 * 4 + 1) * 4, (2047 * 4 + 3) * 4)]).toEqual([255,0,0,255,0,255,0,255])
  expect([...second.subarray(4, 12)]).toEqual([0,0,255,255,0,0,0,0])
  expect([...second.subarray(0, 4)]).toEqual([0,0,0,0])
})
it("rotates clockwise about artwork center", async () => {
  await renderGangSheetSegments({ items: [placement({ xIn: 1, yIn: 1, rotationDeg: 90 })], originals: [await source()], sheetWidthIn: 4, sheetLengthIn: 4, targetDpi: 1, outputDirectory: directory })
  const pixels = await sharp(join(directory, "segment-00001.png")).raw().toBuffer()
  expect([...pixels.subarray(20, 28)]).toEqual([0,0,255,255,255,0,0,255])
})
it.each([NaN, Infinity, 0, -1])("rejects invalid sheet dimension %s", async sheetWidthIn => {
  await expect(renderGangSheetSegments({ items: [], originals: [], sheetWidthIn, sheetLengthIn: 1, targetDpi: 1, outputDirectory: directory })).rejects.toThrow(/dimension/i)
})
it("rejects excessive single-item transforms", async () => {
  await expect(renderGangSheetSegments({ items: [placement({ xIn: 0, yIn: 0, widthIn: 8000, heightIn: 8000 })], originals: [await source()], sheetWidthIn: 8000, sheetLengthIn: 8000, targetDpi: 1, outputDirectory: directory })).rejects.toThrow(/60.?000.?000|60 million/)
})
it("rejects missing originals and out of bounds pixel placements", async () => {
  const options = { items: [placement({ xIn: -2, yIn: 0 })], originals: [await source()], sheetWidthIn: 4, sheetLengthIn: 4, targetDpi: 1, outputDirectory: directory }
  await expect(renderGangSheetSegments(options)).rejects.toThrow(/bounds/i)
  await expect(renderGangSheetSegments({ ...options, originals: [] })).rejects.toThrow(/original/i)
})
it("rasterizes SVG at target density with transparent surrounding space", async () => {
  const original = { artworkId: "art", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><rect x="1" width="1" height="2" fill="red"/></svg>'), metadata: { mimeType: "image/svg+xml", pixelWidth: 2, pixelHeight: 2 } }
  await renderGangSheetSegments({ items: [placement({ xIn: 1, yIn: 1 })], originals: [original], sheetWidthIn: 4, sheetLengthIn: 4, targetDpi: 4, outputDirectory: directory })
  const { data, info } = await sharp(join(directory, "segment-00001.png")).raw().toBuffer({ resolveWithObject: true })
  expect(info).toMatchObject({ width: 16, height: 16, channels: 4 })
  expect([...data.subarray((4 * 16 + 8) * 4, (4 * 16 + 8) * 4 + 4)]).toEqual([255,0,0,255])
  expect(data[(4 * 16 + 7) * 4 + 3]).toBe(0)
  const manifest = JSON.parse(await readFile(join(directory, "manifest.json"), "utf8"))
  expect(manifest.items[0]).toMatchObject({ effectiveDpi: null, sourceKind: "vector" })
})
