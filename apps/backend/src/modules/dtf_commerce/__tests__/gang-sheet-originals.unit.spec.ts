import { verifyGangSheetOriginals } from "../gang-sheet-originals"
function png(w: number, h: number) { const b = Buffer.alloc(40); Buffer.from([137,80,78,71,13,10,26,10]).copy(b); b.writeUInt32BE(w,16); b.writeUInt32BE(h,20); b[25]=6; return b.toString("base64") }
it("checks decoded source pixels and retains one original for repeated placements", () => {
  const originals = [{ artworkId: "a", fileName: "logo.png", mimeType: "image/png", fileBase64: png(1500,1500) }]
  const items = [{ artworkId: "a", pixelWidth: 1500, pixelHeight: 1500, mimeType: "image/png" }, { artworkId: "a", pixelWidth: 1500, pixelHeight: 1500, mimeType: "image/png" }]
  expect(verifyGangSheetOriginals(originals, items)).toHaveLength(1)
  expect(() => verifyGangSheetOriginals(originals, [{ ...items[0], pixelWidth: 3000 }])).toThrow()
  expect(() => verifyGangSheetOriginals([], items)).toThrow()
})
