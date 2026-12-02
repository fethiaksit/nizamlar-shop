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

test("home Dimaac rack remains a decorative interactive experience", async ({ page }) => {
  await page.goto("/tr")
  const rack = page.getByTestId("home-dimaac-rack")
  await rack.scrollIntoViewIfNeeded()

  await expect(rack).toBeVisible()
  await expect(
    page.locator('[data-testid="dtf-sales-options"] + [data-testid="home-dimaac-rack"]'),
  ).toHaveCount(1)
  await expect(rack.locator("canvas")).toBeVisible({ timeout: 60_000 })
  await expect(rack.getByRole("link")).toHaveCount(0)
  await expect(
    rack.getByRole("button", {
      name: /sepete|satın al|ürünü incele|ürün detayı|beden|stok|price/i,
    }),
  ).toHaveCount(0)
  await expect(rack.locator('button:has-text("Ürünü İncele")')).toHaveCount(0)

  const garments = rack.locator("[data-garments] button")
  await expect.poll(() => garments.count()).toBeGreaterThan(1)
  await expect(rack.locator("[data-garments]")).toHaveAttribute(
    "aria-hidden",
    "false",
  )
  await garments.nth(1).focus()
  await expect(rack.getByRole("status")).not.toBeEmpty()
  await expect(page).toHaveURL(/\/tr$/)
})

test("home Dimaac rack provides a static image without WebGL", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Fallback behavior is viewport-independent")
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type,
      ...args
    ) {
      if (type === "webgl" || type === "webgl2") return null
      return getContext.call(this, type, ...args)
    } as typeof HTMLCanvasElement.prototype.getContext
  })
  await page.goto("/tr")
  const rack = page.getByTestId("home-dimaac-rack")
  await rack.scrollIntoViewIfNeeded()
  await expect(page.getByTestId("home-dimaac-static-fallback")).toBeVisible()
  await expect(rack.getByRole("img")).toHaveAttribute(
    "alt",
    "Nizamlar DTF baskılı tekstil koleksiyonu",
  )
  await expect(rack.locator("canvas")).toHaveCount(0)
})
