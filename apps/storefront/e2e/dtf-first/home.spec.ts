import { expect, test } from "@playwright/test"

for (const country of ["tr", "us"]) {
  test(`${country}: DTF is primary and textile remains available`, async ({ page }) => {
    await page.goto(`/${country}`)
    await expect(page.getByTestId("dtf-first-home")).toBeVisible()
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      country === "tr" ? "Tasarım Sizden. Baskı Bizden." : "Your Design. Our Print."
    )
    await expect(page.getByTestId("dtf-hero-create")).toHaveAttribute("href", `/${country}/gang-sheet-builder`)
    await expect(page.getByTestId("dtf-hero-upload")).toHaveAttribute("href", `/${country}/dtf/upload`)
    await expect(page.getByTestId("dtf-textiles-link")).toHaveAttribute("href", `/${country}/textiles`)
    await page.getByTestId("nav-menu-button").click()
    await expect(page.getByTestId("nav-menu-popup").getByRole("link", { name: country === "tr" ? "Hazır Dosya Yükle" : "Upload Ready File", exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}
