import { expect, test } from "@playwright/test"
import path from "node:path"
for (const width of [390, 768, 1024, 1440, 1920]) {
  test(`DTF First separate candidate ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "Viewport matrix runs once")
    await page.setViewportSize({ width, height: 1000 })
    for (const country of ["tr", "us"]) {
      await page.goto(`/${country}`)
      await expect(page.getByTestId("dtf-first-home")).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      await page.screenshot({ path: path.resolve(__dirname, `../visual/dtf-first-candidates/${country}-home-${width}.png`), fullPage: true, animations: "disabled" })
    }
  })
}
test("textile page retains interactive rack and 3D experience", async ({ page }, info) => {
  await page.goto("/tr/textiles")
  await expect(page.locator("#collection-rack")).toBeAttached()
  await expect(page.getByTestId("popular-products-section")).toBeAttached()
  const studio = page.getByTestId("tshirt3d-section")
  await studio.scrollIntoViewIfNeeded()
  await expect(studio.locator("canvas")).toBeVisible({ timeout: 60000 })
  await page.getByTestId("tshirt3d-customize-btn").click()
  await expect(studio).toHaveAttribute("data-mode", "customizer")
  await page.screenshot({ path: path.resolve(__dirname, `../visual/dtf-first-candidates/textiles-${info.project.name}.png`), animations: "disabled" })
})
