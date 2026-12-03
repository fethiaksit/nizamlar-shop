import { expect, test, type Page } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  __dirname,
  "../../../../artifacts/navigation-verification"
)

const REQUIRED_PATHS = [
  "",
  "/dtf",
  "/dtf/ready-transfers",
  "/gang-sheet-builder",
  "/dtf/upload",
  "/dtf/upload?mode=custom",
  "/dtf/wholesale",
  "/textiles",
  "/store",
  "/textiles#popular-products",
  "/textiles#tshirt3d-experience",
  "/how-to-apply",
  "/order-tracking",
  "/account",
  "/cart",
  "/shipping",
  "/returns",
  "/contact",
  "/terms",
  "/privacy",
  "/search",
  "/categories/shirts",
  "/categories/sweatshirts",
  "/categories/pants",
  "/categories/merch",
] as const

function attachErrorCollector(page: Page) {
  const errors: string[] = []
  page.on("pageerror", (err) => {
    errors.push(`pageerror: ${err.message}`)
  })
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text()
      // Ignore benign WebGL headless fallback warnings and expected TR quote server-action 500 when regional tariff is unconfigured
      if (
        /webgl|three\.webglrenderer/i.test(text) ||
        /Failed to load resource: the server responded with a status of (404|500)/i.test(
          text
        )
      ) {
        return
      }
      errors.push(`console.error: ${text}`)
    }
  })
  page.on("response", (res) => {
    const url = res.url()
    const isServerAction = Boolean(res.request().headers()["next-action"])
    if (
      url.startsWith("http://localhost:8000") &&
      !url.includes("/_next/") &&
      !url.includes("favicon") &&
      !isServerAction &&
      res.status() >= 400
    ) {
      errors.push(`HTTP ${res.status()} on ${url}`)
    }
  })
  return errors
}

test.describe("Nizamlar DTF First — Complete Navigation, Side Menu, Footer & Route Verification", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
  })

  for (const country of ["tr", "us"] as const) {
    test(`${country.toUpperCase()} — verifies all 25 required routes & anchor scrolling without 404/500`, async ({
      page,
    }, info) => {
      test.skip(info.project.name !== "desktop", "Route matrix runs once per market")
      const errors = attachErrorCollector(page)

      for (const routeSuffix of REQUIRED_PATHS) {
        const targetUrl = `/${country}${routeSuffix}`
        const response = await page.goto(targetUrl, {
          waitUntil: "domcontentloaded",
        })
        if (response !== null) {
          expect(
            response.status(),
            `Expected 200 status for ${targetUrl}`
          ).toBe(200)
        }

        await expect(page.locator("body")).not.toContainText(
          /This page could not be found|Page not found/i
        )
        await expect(page.locator("[data-testid='policy-placeholder']")).toHaveCount(0)

        if (routeSuffix.includes("#")) {
          const anchorId = routeSuffix.split("#")[1]
          const section = page.locator(`#${anchorId}`)
          await expect(section).toBeAttached()
          await expect
            .poll(
              async () => {
                const box = await section.boundingBox()
                return box ? Math.abs(box.y) < 350 : false
              },
              { timeout: 6000 }
            )
            .toBe(true)
        }
      }

      if (country === "tr") {
        await page.goto("/tr/categories/shirts", { waitUntil: "domcontentloaded" })
        await expect(page.getByTestId("category-page-title")).toHaveText("Tişörtler")
        await page.goto("/tr/categories/sweatshirts", { waitUntil: "domcontentloaded" })
        await expect(page.getByTestId("category-page-title")).toHaveText("Sweatshirtler")
        await page.goto("/tr/categories/pants", { waitUntil: "domcontentloaded" })
        await expect(page.getByTestId("category-page-title")).toHaveText("Pantolonlar")
        await page.goto("/tr/categories/merch", { waitUntil: "domcontentloaded" })
        await expect(page.getByTestId("category-page-title")).toHaveText("Aksesuar & Tekstil")
      } else {
        await page.goto("/us/categories/shirts", { waitUntil: "domcontentloaded" })
        await expect(page.getByTestId("category-page-title")).toHaveText("T-Shirts")
      }

      expect(errors).toEqual([])
    })

    test(`${country.toUpperCase()} — clicks every Side Menu link, tests submenu accordions, Escape, backdrop, close button & scroll lock`, async ({
      page,
    }, info) => {
      test.skip(info.project.name !== "desktop", "Full click walk runs in desktop project")
      const errors = attachErrorCollector(page)

      await page.goto(`/${country}`, { waitUntil: "load" })
      const menuBtn = page.getByTestId("nav-menu-button")
      const popup = page.getByTestId("nav-menu-popup")

      // 1. Open menu & check body scroll lock (wait for React hydration if needed)
      await expect(async () => {
        if (!(await popup.isVisible())) {
          await menuBtn.click()
        }
        await expect(popup).toBeVisible({ timeout: 2000 })
      }).toPass({ timeout: 15000 })
      expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden")

      // Verify CountrySelect localization & no overflow
      const countryBtn = popup.getByTestId("country-select-button")
      await expect(countryBtn).toBeVisible()
      if (country === "tr") {
        await expect(countryBtn).toContainText("Gönderim ülkesi:")
        await expect(countryBtn).toContainText("Türkiye")
        // Verify no duplicate "Koleksiyon"
        const koleksiyonCount = await popup
          .locator("a")
          .filter({ hasText: /^Koleksiyon(lar)?$/ })
          .count()
        expect(koleksiyonCount).toBe(1)
      } else {
        await expect(countryBtn).toContainText("Shipping to:")
        await expect(countryBtn).toContainText("United States")
      }

      // 2. Test collapsible submenus (DTF & Tekstil)
      const dtfToggle = popup.getByTestId("submenu-toggle-dtf-print")
      await expect(dtfToggle).toHaveAttribute("aria-expanded", "true")
      await dtfToggle.click()
      await expect(dtfToggle).toHaveAttribute("aria-expanded", "false")
      await expect(popup.getByTestId("gang-sheet-builder-link")).toBeHidden()
      await dtfToggle.click()
      await expect(dtfToggle).toHaveAttribute("aria-expanded", "true")
      await expect(popup.getByTestId("gang-sheet-builder-link")).toBeVisible()

      const textilesToggle = popup.getByTestId("submenu-toggle-textiles")
      await textilesToggle.click()
      await expect(textilesToggle).toHaveAttribute("aria-expanded", "false")
      await textilesToggle.click()
      await expect(textilesToggle).toHaveAttribute("aria-expanded", "true")

      // 3. Test close button & scroll unlock
      await page.getByTestId("close-menu-button").click()
      await expect(popup).toBeHidden()
      expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden")

      // 4. Test outside backdrop click
      await menuBtn.click()
      await expect(popup).toBeVisible()
      await page.getByTestId("side-menu-backdrop").click({ position: { x: 10, y: 120 } })
      await expect(popup).toBeHidden()

      // 5. Test Escape key
      await menuBtn.click()
      await expect(popup).toBeVisible()
      await page.keyboard.press("Escape")
      await expect(popup).toBeHidden()

      // 6. Collect all internal links inside SideMenu and click EVERY ONE via real browser clicks
      await menuBtn.click()
      await expect(popup).toBeVisible()
      const sideHrefs = await popup
        .locator("a")
        .evaluateAll((els) =>
          els
            .map((el) => el.getAttribute("href") || "")
            .filter((href) => href.startsWith("/"))
        )
      // Ensure DTF Baskı and Hazır DTF Transferler do NOT share the same href
      expect(sideHrefs).toContain(`/${country}/dtf`)
      expect(sideHrefs).toContain(`/${country}/dtf/ready-transfers`)
      await page.keyboard.press("Escape")

      for (const expectedHref of sideHrefs) {
        await menuBtn.click()
        await expect(popup).toBeVisible()
        const link = popup.locator(`a[href="${expectedHref}"]`).first()
        await expect(link).toBeVisible()
        await link.click()

        await expect(popup).toBeHidden()
        expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden")

        const [pathAndQuery] = expectedHref.split("#")
        await expect(page).toHaveURL(
          new RegExp(pathAndQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        )
        await expect(page.locator("body")).not.toContainText(
          /This page could not be found|Page not found/i
        )
      }

      expect(errors).toEqual([])
    })

    test(`${country.toUpperCase()} — clicks every Desktop Navbar & Footer link including logo`, async ({
      page,
    }, info) => {
      test.skip(info.project.name !== "desktop", "Desktop nav & footer click walk")
      const errors = attachErrorCollector(page)

      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto(`/${country}`, { waitUntil: "load" })

      // Desktop dropdown DTF & Tekstil click verification
      for (const dropdownId of ["dtf-print", "textiles"]) {
        const trigger = page.getByTestId(`nav-dropdown-${dropdownId}`)
        const panel = page.getByTestId(`nav-dropdown-panel-${dropdownId}`)
        await expect(async () => {
          if (!(await panel.isVisible())) {
            await trigger.click()
          }
          await expect(panel).toBeVisible({ timeout: 2000 })
        }).toPass({ timeout: 15000 })
        const childHrefs = await panel
          .locator("a")
          .evaluateAll((els) => els.map((a) => a.getAttribute("href") || ""))
        expect(childHrefs.length).toBeGreaterThan(1)
        // Click first child link and verify dropdown closes & navigates
        await panel.locator("a").nth(1).click()
        await expect(panel).toBeHidden()
        await expect(page).toHaveURL(
          new RegExp(
            childHrefs[1].split("#")[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
          )
        )
      }

      // Footer verification
      await page.goto(`/${country}`, { waitUntil: "domcontentloaded" })
      const footer = page.locator("footer.brand-footer")
      await footer.scrollIntoViewIfNeeded()

      if (country === "tr") {
        const footerText = (await footer.textContent()) || ""
        expect(footerText).not.toMatch(/\b(Shirts|Sweatshirts|Pants|Merch)\b/)
        expect(footerText).toContain("Nizamlar Baskı")
        expect(footerText).toContain("DTF Transfer Baskı Stüdyosu")
        expect(footerText).toContain("Tişörtler")
        expect(footerText).toContain("Sweatshirtler")
        expect(footerText).toContain("Pantolonlar")
      }

      // Click brand-footer-logo directly (verifying inline-block hit box!)
      const footerLogo = page.getByTestId("footer-brand-logo")
      await footerLogo.scrollIntoViewIfNeeded()
      await footerLogo.click()
      await expect(page).toHaveURL(new RegExp(`/${country}$`))

      // Click every link in .brand-footer-grid
      const footerHrefs = await page
        .locator(".brand-footer-grid a")
        .evaluateAll((els) =>
          Array.from(
            new Set(
              els
                .map((a) => a.getAttribute("href") || "")
                .filter((href) => href.startsWith("/"))
            )
          )
        )
      expect(footerHrefs.length).toBeGreaterThanOrEqual(16)

      for (const href of footerHrefs) {
        await page.goto(`/${country}`, { waitUntil: "domcontentloaded" })
        const link = page.locator(`.brand-footer-grid a[href="${href}"]`).first()
        await link.scrollIntoViewIfNeeded()
        await link.click()
        const [pathAndQuery] = href.split("#")
        await expect(page).toHaveURL(
          new RegExp(pathAndQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        )
        await expect(page.locator("body")).not.toContainText(
          /This page could not be found|Page not found/i
        )
      }

      expect(errors).toEqual([])
    })
  }

  test("Responsive matrix (390, 768, 1024, 1440, 1920) — zero overflow, mobile footer accordions & screenshots", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop", "Runs across explicit viewport matrix")
    const errors = attachErrorCollector(page)

    for (const width of [390, 768, 1024, 1440, 1920]) {
      const height = width <= 768 ? 844 : 900
      await page.setViewportSize({ width, height })

      for (const country of ["tr", "us"] as const) {
        await page.goto(`/${country}`, { waitUntil: "domcontentloaded" })
        await expect(page.getByTestId("dtf-first-home")).toBeVisible()

        // Zero horizontal overflow with menu closed
        const overflowClosed = await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth
        )
        expect(
          overflowClosed,
          `Horizontal overflow on /${country} at ${width}px (closed)`
        ).toBe(true)

        // Open side menu and check bounds + zero horizontal overflow
        await page.getByTestId("nav-menu-button").click()
        const popup = page.getByTestId("nav-menu-popup")
        await expect(popup).toBeVisible()
        const popupBox = await popup.boundingBox()
        expect(popupBox).not.toBeNull()
        expect(popupBox!.x).toBeGreaterThanOrEqual(0)
        expect(popupBox!.x + popupBox!.width).toBeLessThanOrEqual(width)

        const countryBtnBox = await popup
          .getByTestId("country-select-button")
          .boundingBox()
        expect(countryBtnBox).not.toBeNull()
        expect(countryBtnBox!.x + countryBtnBox!.width).toBeLessThanOrEqual(width)

        if (width === 390 || width === 1440) {
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `${country}-sidemenu-${width}.png`),
            animations: "disabled",
          })
        }

        await page.getByTestId("close-menu-button").click()
        await expect(popup).toBeHidden()

        // Test mobile footer accordion at 390px
        if (width === 390) {
          const textilesAccordion = page.getByTestId(
            "footer-accordion-footer-textiles"
          )
          await textilesAccordion.scrollIntoViewIfNeeded()
          await expect(textilesAccordion).toBeVisible()
          await expect(textilesAccordion).toHaveAttribute("aria-expanded", "false")
          await textilesAccordion.click()
          await expect(textilesAccordion).toHaveAttribute("aria-expanded", "true")

          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `${country}-footer-mobile-390.png`),
            animations: "disabled",
          })
        }

        if (width === 1440) {
          await page.locator("footer.brand-footer").scrollIntoViewIfNeeded()
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `${country}-footer-desktop-1440.png`),
            animations: "disabled",
          })
          await page.evaluate(() => window.scrollTo(0, 0))
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `${country}-navbar-desktop-1440.png`),
            animations: "disabled",
          })
        }
      }
    }

    expect(errors).toEqual([])
  })
})
