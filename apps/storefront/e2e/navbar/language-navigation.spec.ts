import { expect, test, type Page, type APIRequestContext, type BrowserContext } from "@playwright/test"

const backend = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
const apiHeaders = { "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "" }

async function createLocalCart(request: APIRequestContext, context: BrowserContext) {
  test.skip(!["localhost", "127.0.0.1"].includes(new URL(backend).hostname), "Cart fixture only creates local test data")
  const regionsResponse = await request.get(`${backend}/store/regions`, { headers: apiHeaders })
  expect(regionsResponse.ok()).toBe(true)
  const { regions } = await regionsResponse.json()
  const region = regions.find((candidate: { countries: { iso_2: string }[] }) => candidate.countries?.some((country) => country.iso_2 === "us")) || regions[0]
  const productsResponse = await request.get(`${backend}/store/products?limit=1&fields=id,*variants&region_id=${region.id}`, { headers: apiHeaders })
  expect(productsResponse.ok()).toBe(true)
  const { products } = await productsResponse.json()
  expect(products[0]?.variants[0]?.id).toBeTruthy()
  const response = await request.post(`${backend}/store/carts`, {
    headers: apiHeaders,
    data: { region_id: region.id, items: [{ variant_id: products[0].variants[0].id, quantity: 1 }] },
  })
  expect(response.ok()).toBe(true)
  const { cart } = await response.json()
  expect(cart.items).toHaveLength(1)
  await context.addCookies([{ name: "_medusa_cart_id", value: cart.id, url: process.env.E2E_BASE_URL || "http://localhost:8000", httpOnly: true, sameSite: "Lax" }])
  return cart.id as string
}

async function readCart(request: APIRequestContext, id: string) {
  const response = await request.get(`${backend}/store/carts/${id}`, { headers: apiHeaders })
  expect(response.ok()).toBe(true)
  const { cart } = await response.json()
  return { id: cart.id, region: cart.region_id, currency: cart.currency_code, items: cart.items.map((item: { id: string; quantity: number; unit_price: number }) => ({ id: item.id, quantity: item.quantity, unitPrice: item.unit_price })) }
}

async function openPage(page: Page) {
  const response = await page.goto("/us/how-to-apply?source=language-test")
  expect(response?.status()).toBe(200)
  await expect(page.getByTestId("nav-menu-button")).toBeVisible()
}

async function changeLanguage(page: Page, language: "en" | "tr") {
  await page.getByTestId("nav-language-button").click()
  await page.getByRole("menuitem", { name: language === "tr" ? /Türkçe/ : /English/ }).click()
  await expect(page.locator("html")).toHaveAttribute("lang", language)
}

test("language changes preserve US route, query and cart cookies across refresh", async ({ page, context, request }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()) })
  const cartId = await createLocalCart(request, context)
  const cartSnapshot = await readCart(request, cartId)
  await openPage(page)
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  const cartBefore = (await context.cookies()).filter((cookie) => /cart/i.test(cookie.name))
  await changeLanguage(page, "tr")
  await expect(page).toHaveURL(/\/us\/how-to-apply\?source=language-test$/)
  await expect(page.getByTestId("nav-language-button")).toContainText("TR")
  await page.getByTestId("nav-menu-button").click()
  await expect(page.getByTestId("nav-menu-popup")).toContainText("DTF Baskılar")
  await page.keyboard.press("Escape")
  await page.reload()
  await expect(page.locator("html")).toHaveAttribute("lang", "tr")
  expect((await context.cookies()).find((cookie) => cookie.name === "_medusa_locale")?.value).toBe("tr")
  expect((await context.cookies()).filter((cookie) => /cart/i.test(cookie.name))).toEqual(cartBefore)
  await changeLanguage(page, "en")
  await expect(page).toHaveURL(/\/us\/how-to-apply\?source=language-test$/)
  await expect(page.getByTestId("nav-language-button")).toContainText("EN")
  expect(await readCart(request, cartId)).toEqual(cartSnapshot)
  const quoteResponse = await request.post(`${backend}/store/dtf/quote`, {
    headers: apiHeaders,
    data: { productType: "ready_to_press", unit: "in", width: 10, height: 11, quantity: 1 },
  })
  expect(quoteResponse.ok()).toBe(true)
  expect((await quoteResponse.json()).quote.currencyCode).toBe("USD")
  expect(errors).toEqual([])
})

test("navbar panels dismiss with Escape and outside click without overflow", async ({ page }) => {
  await openPage(page)
  const menu = page.getByTestId("nav-menu-popup")
  await page.getByTestId("nav-menu-button").click()
  await expect(menu).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
  await page.getByTestId("nav-menu-button").click()
  await page.getByTestId("side-menu-backdrop").click({ position: { x: 4, y: 100 } })
  await expect(menu).toBeHidden()
  await page.getByTestId("nav-language-button").click()
  await expect(page.getByRole("menuitem", { name: /Türkçe/ })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("menuitem", { name: /Türkçe/ })).toBeHidden()
  await page.getByTestId("nav-language-button").click()
  await page.locator("main").last().click({ position: { x: 4, y: 200 } })
  await expect(page.getByRole("menuitem", { name: /Türkçe/ })).toBeHidden()
  await page.getByTestId("nav-cart-link").click()
  const dropdown = page.getByTestId("nav-cart-dropdown")
  await expect(dropdown).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dropdown).toBeHidden()
  await page.getByTestId("nav-cart-link").click()
  await expect(dropdown).toBeVisible()
  await page.getByTestId("nav-menu-button").click()
  await expect(menu).toBeVisible()
  await expect(dropdown).toBeHidden()
  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
  await page.getByTestId("nav-cart-link").click()
  await expect(dropdown).toBeVisible()
  await page.locator("main").last().click({ position: { x: 4, y: 200 } })
  await expect(dropdown).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  const header = page.locator("header").first()
  for (const id of ["nav-store-link", "nav-search-button", "nav-cart-link", "nav-menu-button", "nav-language-button"]) {
    const rect = await header.getByTestId(id).boundingBox()
    expect(rect).not.toBeNull()
    expect(rect!.x).toBeGreaterThanOrEqual(0)
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  }
})

test("navbar links reach their US pages and search is dismissible", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()) })
  await openPage(page)
  for (const href of ["/store", "/gang-sheet-builder", "/how-to-apply", "/order-tracking", "/account", "/cart"]) {
    await page.getByTestId("nav-menu-button").click()
    const link = page.getByTestId("nav-menu-popup").locator(`a[href="/us${href}"]`)
    await expect(link).toBeVisible()
    await link.click()
    await expect(page).toHaveURL(new RegExp(`/us${href}$`))
    await expect(page.getByTestId("nav-menu-popup")).toBeHidden()
    await expect(page.locator("body")).not.toContainText("This page could not be found")
  }
  await page.getByTestId("nav-store-link").click()
  await expect(page).toHaveURL(/\/us$/)
  await page.getByTestId("nav-search-button").click()
  await expect(page.getByTestId("search-drawer")).toBeVisible()
  await expect(page.getByTestId("search-input")).toHaveAttribute("placeholder", /Search/)
  await page.keyboard.press("Escape")
  await expect(page.getByTestId("search-drawer")).toBeHidden()
  await page.getByTestId("nav-menu-button").click()
  await expect(page.getByTestId("nav-menu-popup").locator('a[href="https://nizamlarbaski.com"]')).toHaveAttribute("target", "_blank")
  expect(errors).toEqual([])
})

test("unsupported language cookies fall back to English in the US market", async ({ page, context }) => {
  await context.addCookies([{ name: "_medusa_locale", value: "xx-invalid", url: process.env.E2E_BASE_URL || "http://localhost:8000" }])
  await openPage(page)
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(page.getByTestId("nav-language-button")).toContainText("EN")
  await expect(page).toHaveURL(/\/us\/how-to-apply\?source=language-test$/)
})
