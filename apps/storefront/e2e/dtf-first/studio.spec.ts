import { expect, test } from "@playwright/test"
import path from "node:path"
test("studio keeps multiple artworks and auto-nests without losing them", async ({ page }, info) => {
  await page.goto("/us/gang-sheet-builder")
  await expect(page.getByTestId("gang-sheet-builder-page")).toBeVisible()
  await page.getByTestId("gang-sheet-file-input").setInputFiles([
    path.resolve(__dirname, "../../public/tshirt3d/nizamlar-logo-decal.png"),
    path.resolve(__dirname, "../../public/tshirt3d/nizamlar-full-pattern.png"),
  ])
  const items = page.locator('[data-testid^="gang-sheet-item-"]')
  await expect(items).toHaveCount(2)
  await page.getByTestId("gang-sheet-viewport").scrollIntoViewIfNeeded()
  await page.screenshot({ path: path.resolve(__dirname, `../visual/dtf-first-candidates/studio-${info.project.name}.png`), animations: "disabled" })
  await page.getByTestId("gang-auto-place").click()
  await expect(items).toHaveCount(2)
  if (info.project.name !== "desktop") {
    const panel = page.getByRole("button", { name: "Edit & order", exact: true })
    await panel.click()
    await expect(page.getByTestId("gang-sheet-validation-panel")).toBeVisible()
    await page.getByRole("button", { name: "Close panel", exact: true }).click()
    await expect(page.getByTestId("gang-sheet-validation-panel")).toBeHidden()
  }
})
