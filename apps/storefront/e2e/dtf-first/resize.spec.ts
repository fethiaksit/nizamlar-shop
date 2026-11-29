import { expect, test } from "@playwright/test"
import { resizeGangSheetItem } from "../../src/modules/gang-sheet-builder/resize-item"

const original = { xIn: 2, yIn: 3, widthIn: 4, heightIn: 2, rotationDeg: 0 }

test("unlocked resize follows both pointer axes", () => {
  expect(resizeGangSheetItem(original, 2, 3, false)).toEqual({
    xIn: 2, yIn: 3, widthIn: 6, heightIn: 5,
  })
})

test("90 degree resize keeps the original rotated top-left world anchor", () => {
  const result = resizeGangSheetItem({ ...original, rotationDeg: 90 }, -1, 2, false)
  expect(result.widthIn).toBeCloseTo(6)
  expect(result.heightIn).toBeCloseTo(3)
  expect(result.xIn).toBeCloseTo(0.5)
  expect(result.yIn).toBeCloseTo(3.5)
})

test("aspect lock projects onto the original diagonal", () => {
  expect(resizeGangSheetItem(original, 2, 1, true)).toEqual({
    xIn: 2, yIn: 3, widthIn: 6, heightIn: 3,
  })
})

test("crossing the anchor clamps positive size and retains aspect", () => {
  const result = resizeGangSheetItem(original, -20, -20, true)
  expect(result.widthIn).toBeCloseTo(0.2)
  expect(result.heightIn).toBeCloseTo(0.1)
  expect(result.xIn).toBeCloseTo(2)
  expect(result.yIn).toBeCloseTo(3)
})

test("arbitrary rotated resize preserves its world anchor", () => {
  const result = resizeGangSheetItem({ ...original, rotationDeg: 45 }, Math.SQRT2, Math.SQRT2, false)
  expect(result.widthIn).toBeCloseTo(6)
  expect(result.heightIn).toBeCloseTo(2)
  expect(result.xIn).toBeCloseTo(1 + Math.SQRT1_2)
  expect(result.yIn).toBeCloseTo(3 + Math.SQRT1_2)
})

test("proof hides editing overlays and exits without changing artwork", async ({ page }) => {
  await page.goto("/us/gang-sheet-builder")
  await page.getByTestId("gang-sheet-file-input").setInputFiles({
    name: "proof.svg", mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><rect width="600" height="300" fill="red"/></svg>'),
  })
  const artwork = page.locator('[data-testid^="gang-sheet-item-"]').first()
  await expect(artwork).toBeVisible()
  const before = await artwork.getAttribute("style")
  await page.getByRole("button", { name: "Anthracite Fabric", exact: true }).click()
  await expect(page.getByTestId("gang-sheet-surface")).toHaveCSS("background-color", "rgb(34, 35, 37)")
  await expect(page.getByTestId("gang-resize-handle")).toBeVisible()
  await page.getByTestId("gang-proof-toggle").click()
  await expect(page.getByTestId("gang-resize-handle")).toHaveCount(0)
  await expect(page.getByTestId("gang-sheet-ruler-top")).toBeHidden()
  await expect(page.getByTestId("gang-sheet-safe-margin")).toBeHidden()
  await expect(page.getByTestId("gang-transform-inspector")).toBeHidden()
  await expect(page.getByTestId("gang-sheet-surface")).toHaveCSS("background-color", "rgb(255, 255, 255)")
  await expect(artwork).toHaveAttribute("style", before!)
  await page.getByRole("button", { name: "Exit proof preview" }).click()
  await expect(page.getByTestId("gang-resize-handle")).toBeVisible()
  await expect(page.getByTestId("gang-sheet-surface")).toHaveCSS("background-color", "rgb(34, 35, 37)")
})

test("pointer resize commits one undoable change", async ({ page }) => {
  await page.goto("/us/gang-sheet-builder")
  await page.getByTestId("gang-sheet-file-input").setInputFiles({
    name: "resize.svg", mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><rect width="600" height="300" fill="red"/></svg>'),
  })
  const artwork = page.locator('[data-testid^="gang-sheet-item-"]').first()
  await expect(artwork).toBeVisible()
  const before = await artwork.boundingBox()
  const position = await artwork.evaluate((element) => ({
    left: (element as HTMLElement).style.left,
    top: (element as HTMLElement).style.top,
  }))
  const handle = await page.getByTestId("gang-resize-handle").boundingBox()
  expect(handle).not.toBeNull()
  await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + handle!.height / 2)
  await page.mouse.down()
  await page.mouse.move(handle!.x + handle!.width / 2 + 48, handle!.y + handle!.height / 2 + 24, { steps: 5 })
  await page.mouse.up()
  const after = await artwork.boundingBox()
  expect(after!.width).toBeCloseTo(before!.width + 48, 0)
  expect(after!.height).toBeCloseTo(before!.height + 24, 0)
  await expect(artwork).toHaveCSS("left", position.left)
  await expect(artwork).toHaveCSS("top", position.top)
  await page.getByTestId("gang-undo").click()
  const undone = await artwork.boundingBox()
  expect(undone!.width).toBeCloseTo(before!.width, 0)
  await page.getByTestId("gang-redo").click()
  const redone = await artwork.boundingBox()
  expect(redone!.width).toBeCloseTo(after!.width, 0)
})

test("fit to screen contains the full longest configured sheet", async ({ page }, info) => {
  await page.goto("/us/gang-sheet-builder")
  if (info.project.name !== "desktop") {
    await page.getByRole("button", { name: "Artwork & film", exact: true }).click()
  }
  await page.getByTestId("gang-sheet-length-select").selectOption("120")
  if (info.project.name !== "desktop") {
    await page.getByRole("button", { name: "Close panel", exact: true }).click()
  }
  await page.getByTestId("gang-fit-screen").click()
  const sheet = await page.getByTestId("gang-sheet-surface").boundingBox()
  const viewport = await page.getByTestId("gang-sheet-viewport").boundingBox()
  expect(sheet).not.toBeNull()
  expect(viewport).not.toBeNull()
  expect(sheet!.x).toBeGreaterThanOrEqual(viewport!.x)
  expect(sheet!.y).toBeGreaterThanOrEqual(viewport!.y)
  expect(sheet!.x + sheet!.width).toBeLessThanOrEqual(viewport!.x + viewport!.width)
  expect(sheet!.y + sheet!.height).toBeLessThanOrEqual(viewport!.y + viewport!.height)
})
