import { defineConfig } from "@playwright/test"
import { existsSync } from "node:fs"

for (const name of [".env.local", ".env"]) {
  if (existsSync(name)) process.loadEnvFile(name)
}

export default defineConfig({
  testDir: "./e2e/navbar",
  testIgnore: ["**/._*"],
  timeout: 300_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [["list"], ["json", { outputFile: "../../artifacts/navbar-language/results.json" }]],
  outputDir: "../../artifacts/navbar-language/results",
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:8000",
    launchOptions: { channel: "chrome" },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [375, 390, 768, 1024, 1440, 1920].map((width) => ({
    name: `width-${width}`,
    use: { viewport: { width, height: 900 }, hasTouch: width <= 768 },
  })),
})
