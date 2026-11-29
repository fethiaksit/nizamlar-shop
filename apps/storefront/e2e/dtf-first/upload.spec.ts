import { expect, test } from "@playwright/test"
test("ready-file ordering provides validation without the editor", async ({ page }) => {
  await page.goto("/tr/dtf/upload")
  await expect(page.getByTestId("dtf-ready-file-order")).toBeVisible()
  await expect(page.getByTestId("dtf-upload-cart")).toBeDisabled()
  await page.getByTestId("dtf-upload-input").setInputFiles({ name: "unsafe.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7") })
  await expect(page.getByTestId("dtf-ready-file-order").getByRole("alert")).toContainText("PDF")
})
test("custom-size transfer ordering exposes a physical width independent of roll width", async ({ page }) => {
  await page.goto("/tr/dtf/upload?mode=custom")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Özel Ölçü DTF Baskı")
  await expect(page.getByTestId("dtf-custom-width")).toBeVisible()
})
test("unconfigured regional pricing is returned as a handled action result", async ({ page }) => {
  const response = page.waitForResponse((res) => res.request().method() === "POST" && Boolean(res.request().postData()?.includes("/store/dtf/quote")))
  await page.goto("/tr/gang-sheet-builder")
  await expect(page.getByTestId("gang-sheet-builder-page")).toBeVisible()
  expect((await response).status()).toBe(200)
})
