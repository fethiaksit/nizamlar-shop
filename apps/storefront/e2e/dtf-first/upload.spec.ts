import { expect, test } from "@playwright/test"
test("ready-file ordering provides validation without the editor", async ({ page }) => {
  await page.goto("/tr/dtf/upload")
  await expect(page.getByTestId("dtf-ready-file-order")).toBeVisible()
  await expect(page.getByTestId("dtf-upload-cart")).toBeDisabled()
  await page.getByTestId("dtf-upload-input").setInputFiles({ name: "unsafe.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7") })
  await expect(page.getByTestId("dtf-ready-file-order").getByRole("alert")).toContainText("PDF")
})
