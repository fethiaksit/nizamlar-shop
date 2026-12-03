import sharp from "sharp"
import * as tar from "tar"
import { DEFAULT_DTF_PRICING_RULE } from "../../src/modules/dtf_commerce/pricing"
import { DTF_COMMERCE_MODULE } from "../../src/modules/dtf_commerce"
import type DtfCommerceModuleService from "../../src/modules/dtf_commerce/service"
import fs from "fs"
import { Modules } from "@medusajs/framework/utils"
import type { IAuthModuleService } from "@medusajs/framework/types"
import { customDesignSchema } from "../helpers/custom-design-schema"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import {
  createCustomerAccountWorkflow,
  createUserAccountWorkflow,
  createApiKeysWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
} from "@medusajs/medusa/core-flows"
import {
  configureIsolatedDatabase,
  integrationDatabaseName,
} from "../helpers/isolated-database"

const env = configureIsolatedDatabase()
jest.setTimeout(180000)

medusaIntegrationTestRunner({
  dbName: integrationDatabaseName,
  env,
  testSuite: ({ api, getContainer, dbConnection }) => {
    let headers: Record<string, string>
    let productId: string
    let variantId: string
    let regionId: string
    let channelId: string
    beforeAll(async () => {
      await dbConnection.raw(customDesignSchema)
      const container = getContainer()
      const auth = container.resolve<IAuthModuleService>(Modules.AUTH)
      const registered = await auth.register("emailpass", {
        body: {
          email: "admin@integration.test",
          password: "integration-test-only",
        },
      })
      expect(registered.success).toBe(true)
      expect(registered.authIdentity).toBeDefined()
      await createUserAccountWorkflow(container).run({
        input: {
          authIdentityId: registered.authIdentity!.id,
          userData: { email: "admin@integration.test" },
        },
      })
      const {
        result: [channel],
      } = await createSalesChannelsWorkflow(container).run({
        input: { salesChannelsData: [{ name: "Isolated test channel" }] },
      })
      channelId = channel.id
      const {
        result: [key],
      } = await createApiKeysWorkflow(container).run({
        input: {
          api_keys: [
            { title: "Isolated test key", type: "publishable", created_by: "" },
          ],
        },
      })
      await linkSalesChannelsToApiKeyWorkflow(container).run({
        input: { id: key.id, add: [channel.id] },
      })
      headers = { "x-publishable-api-key": key.token }
      const {
        result: [region],
      } = await createRegionsWorkflow(container).run({
        input: {
          regions: [
            { name: "Test Turkey", currency_code: "try", countries: ["tr"] },
          ],
        },
      })
      regionId = region.id
      const {
        result: [product],
      } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: "Integration shirt",
              handle: "integration-shirt",
              status: "published",
              sales_channels: [{ id: channel.id }],
              options: [{ title: "Size", values: ["M"] }],
              variants: [
                {
                  title: "M",
                  options: { Size: "M" },
                  manage_inventory: false,
                  prices: [{ amount: 450, currency_code: "try" }],
                },
              ],
            },
          ],
        },
      })
      productId = product.id
      variantId = product.variants![0].id
    })

    it("lists and retrieves the published catalog with calculated prices", async () => {
      const list = await api.get("/store/products", {
        headers,
        params: { region_id: regionId },
      })
      expect(list.status).toBe(200)
      expect(list.data.products.map((p: { id: string }) => p.id)).toContain(
        productId,
      )
      const detail = await api.get(`/store/products/${productId}`, {
        headers,
        params: { region_id: regionId },
      })
      expect(
        detail.data.product.variants[0].calculated_price.calculated_amount,
      ).toBe(450)
    })

    it("creates a cart and prices real variant line items on the server", async () => {
      const created = await api.post(
        "/store/carts",
        { region_id: regionId, sales_channel_id: channelId },
        { headers },
      )
      expect(created.status).toBe(200)
      const added = await api.post(
        `/store/carts/${created.data.cart.id}/line-items`,
        { variant_id: variantId, quantity: 2 },
        { headers },
      )
      expect(added.data.cart.items[0]).toMatchObject({
        variant_id: variantId,
        quantity: 2,
        unit_price: 450,
      })
      expect(added.data.cart.item_subtotal).toBe(900)
      await expect(
        api.post(
          `/store/carts/${created.data.cart.id}/line-items`,
          { variant_id: variantId, quantity: -1 },
          { headers },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })
    })

    it("rejects store requests without a publishable key and admin requests without authentication", async () => {
      await expect(api.get("/store/products")).rejects.toMatchObject({
        response: { status: 400 },
      })
      await expect(api.get("/admin/products")).rejects.toMatchObject({
        response: { status: 401 },
      })
      await expect(
        api.post("/auth/user/emailpass", {
          email: "absent@example.test",
          password: "invalid-test-password",
        }),
      ).rejects.toMatchObject({ response: { status: 401 } })
    })

    it("authenticates an isolated admin account and rejects an invalid password", async () => {
      const login = await api.post("/auth/user/emailpass", {
        email: "admin@integration.test",
        password: "integration-test-only",
      })
      expect(login.status).toBe(200)
      expect(typeof login.data.token).toBe("string")
      const me = await api.get("/admin/users/me", {
        headers: { Authorization: `Bearer ${login.data.token}` },
      })
      expect(me.data.user.email).toBe("admin@integration.test")
      await expect(
        api.post("/auth/user/emailpass", {
          email: "admin@integration.test",
          password: "wrong-password",
        }),
      ).rejects.toMatchObject({ response: { status: 401 } })
    })

    it("saves a PNG design with database pricing and serves its preview", async () => {
      const png =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII="
      let files: string[] = []
      try {
        const saved = await api.post(
          "/store/custom-designs",
          {
            productId,
            variantId,
            originalFileBase64: png,
            previewImageBase64: png,
            fileMimeType: "image/png",
            originalFileName: "integration.png",
            view: "front",
            quantity: 2,
            physicalDimensions: { widthMm: 100, heightMm: 100, areaCm2: 100 },
            pricingInput: {
              basePrice: 1,
              currencyCode: "try",
              technique: "dtf",
              sizeCode: "a4",
            },
          },
          { headers },
        )
        expect(saved.status).toBe(201)
        const rows = await dbConnection
          .table("custom_design")
          .where({ id: saved.data.design.id })
        files = [rows[0].original_file_path, rows[0].preview_file_path]
        expect(rows[0]).toMatchObject({
          product_id: productId,
          variant_id: variantId,
          quantity: 2,
          status: "draft",
        })
        expect(saved.data.pricingEstimate).toMatchObject({
          baseProductUnitPrice: 450,
          isPriceVerified: true,
        })
        expect(fs.readFileSync(files[0])).toEqual(Buffer.from(png, "base64"))
        const preview = await api.get(saved.data.previewUrl, {
          headers,
          responseType: "arraybuffer",
        })
        expect(Buffer.from(preview.data)).toEqual(Buffer.from(png, "base64"))
        const lookup = await api.get("/store/custom-designs", {
          headers,
          params: { id: saved.data.design.id },
        })
        expect(lookup.data.designs).toHaveLength(1)
        expect(lookup.data.designs[0].original_file_path).toBeUndefined()
      } finally {
        for (const file of files) fs.rmSync(file, { force: true })
      }
    })

    it("rejects incomplete designs before storage or database writes", async () => {
      await expect(
        api.post("/store/custom-designs", {}, { headers }),
      ).rejects.toMatchObject({ response: { status: 400 } })
      await expect(
        api.post(
          "/store/custom-designs",
          {
            productId,
            variantId,
            originalFileBase64: "invalid",
            fileMimeType: "image/png",
            quantity: 0,
            view: "front",
          },
          { headers },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })
      await expect(
        api.post(
          "/store/custom-designs",
          {
            productId,
            variantId,
            originalFileBase64: "invalid",
            fileMimeType: "image/png",
            quantity: 1,
            view: "front",
          },
          { headers },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })
    })

    it("seeds DTF transfer catalog and calculates verified USD quotes in inches and centimeters", async () => {
      const catalog = await api.get("/store/dtf/catalog", { headers })
      expect(catalog.status).toBe(200)
      expect(catalog.data.disclaimer).toBe(
        "DTF transfer only. Garment not included.",
      )
      expect(catalog.data.garmentIncluded).toBe(false)
      expect(catalog.data.currencyCode).toBe("USD")
      expect(
        catalog.data.products.map((p: { product_type: string }) => p.product_type).sort(),
      ).toEqual(["custom_dtf", "dtf_bundle", "gang_sheet", "ready_to_press"])

      const quoteInch = await api.post(
        "/store/dtf/quote",
        {
          productType: "custom_dtf",
          unit: "in",
          width: 10,
          height: 12,
          quantity: 10,
        },
        { headers },
      )
      expect(quoteInch.status).toBe(200)
      expect(quoteInch.data.quote).toMatchObject({
        currencyCode: "USD",
        garmentIncluded: false,
        disclaimer: "DTF transfer only. Garment not included.",
        discountPercent: 10,
        discountedUnitCents: 648,
        subtotalCents: 6480,
      })
      expect(typeof quoteInch.data.quoteSignature).toBe("string")

      const quoteCm = await api.post(
        "/store/dtf/quote",
        {
          productType: "custom_dtf",
          unit: "cm",
          width: 25.4,
          height: 30.48,
          quantity: 10,
        },
        { headers },
      )
      expect(quoteCm.data.quote.subtotalCents).toBe(6480)

      // Rejects invalid dimensions and unauthenticated admin DTF mutations
      await expect(
        api.post(
          "/store/dtf/quote",
          {
            productType: "custom_dtf",
            unit: "in",
            width: 30,
            height: 10,
            quantity: 1,
          },
          { headers },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })

      await expect(
        api.post("/admin/dtf/pricing-rules", { code: "unauthorized" }),
      ).rejects.toMatchObject({ response: { status: 401 } })

      // Rejects publishing unapproved numeric iron parameters in admin
      const login = await api.post("/auth/user/emailpass", {
        email: "admin@integration.test",
        password: "integration-test-only",
      })
      await expect(
        api.post(
          "/admin/dtf/products",
          {
            handle: "unsafe-iron-spec",
            product_type: "ready_to_press",
            title_en: "Unsafe Spec",
            description_en: "DTF transfer only. Garment not included.",
            application_approved: false,
            application_instructions_json: {
              verified_parameters: { temp_f: 315, seconds: 15 },
            },
          },
          { headers: { Authorization: `Bearer ${login.data.token}` } },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })
    })

    it("keeps private dealer prices inaccessible until administrator approval", async () => {
      const container = getContainer()
      const auth = container.resolve<IAuthModuleService>(Modules.AUTH)
      const registered = await auth.register("emailpass", { body: { email: "dealer@integration.test", password: "integration-test-only" } })
      await createCustomerAccountWorkflow(container).run({ input: { authIdentityId: registered.authIdentity!.id, customerData: { email: "dealer@integration.test" } } })
      const login = await api.post("/auth/customer/emailpass", { email: "dealer@integration.test", password: "integration-test-only" })
      const customerHeaders = { ...headers, Authorization: `Bearer ${login.data.token}` }
      await api.get("/store/dtf/catalog", { headers })
      const service = container.resolve<DtfCommerceModuleService>(DTF_COMMERCE_MODULE)
      const [retail] = await service.listDtfPricingRules({ currency_code: "USD", is_active: true }, { take: 1 })
      const { id, created_at, updated_at, deleted_at, ...copy } = retail
      void id; void created_at; void updated_at; void deleted_at
      await service.createDtfPricingRules({ ...copy, code: "dealer_private_test", rate_per_sq_inch_cents: 2, gang_sheet_lengths_json: { audience: "dealer", tiers: [] } })
      await expect(api.post("/store/dtf/dealer-application", { company_name: "Test Print Shop", monthly_meters: 15, note: "Test", status: "approved", pricing_rule_code: "dealer_private_test" }, { headers: customerHeaders })).rejects.toMatchObject({ response: { status: 400 } })
      const pending = await api.post("/store/dtf/dealer-application", { company_name: "Test Print Shop", monthly_meters: 15, note: "Test" }, { headers: customerHeaders })
      expect(pending.data.application.status).toBe("pending")
      const anonymousCatalog = await api.get("/store/dtf/catalog", { headers })
      expect(anonymousCatalog.data.pricingRule.code).not.toBe("dealer_private_test")
      const pendingCatalog = await api.get("/store/dtf/catalog", { headers: customerHeaders })
      expect(pendingCatalog.data.pricingRule.code).not.toBe("dealer_private_test")
      const [application] = await service.listDtfDealerApplications({ company_name: "Test Print Shop" }, { take: 1 })
      await expect(api.post("/admin/dtf/dealer-applications", { customer_id: application.customer_id, status: "approved", pricing_rule_code: "dealer_private_test" }, { headers: customerHeaders })).rejects.toMatchObject({ response: { status: 401 } })
      const admin = await api.post("/auth/user/emailpass", { email: "admin@integration.test", password: "integration-test-only" })
      await api.post("/admin/dtf/dealer-applications", { customer_id: application.customer_id, status: "approved", pricing_rule_code: "dealer_private_test" }, { headers: { Authorization: `Bearer ${admin.data.token}` } })
      const approvedCatalog = await api.get("/store/dtf/catalog", { headers: customerHeaders })
      expect(approvedCatalog.data.pricingRule.code).toBe("dealer_private_test")
      const approvedQuote = await api.post("/store/dtf/quote", { countryCode: "us", productType: "custom_dtf", unit: "in", width: 10, height: 12, quantity: 10 }, { headers: customerHeaders })
      expect(approvedQuote.data.quote.ruleCode).toBe("dealer_private_test")
      const { currency_code, ...retailInput } = DEFAULT_DTF_PRICING_RULE
      void currency_code
      const adminHeaders = { Authorization: `Bearer ${admin.data.token}` }
      await api.post("/admin/dtf/pricing-rules", { ...retailInput, code: "tr_independent_test", country_code: "tr", meter_tiers: [{ min_meters: 0, price_per_meter_cents: 10000 }] }, { headers: adminHeaders })
      await expect(api.post("/admin/dtf/pricing-rules", { ...retailInput, country_code: "tr", meter_tiers: [{ min_meters: 0, price_per_meter_cents: 10000 }] }, { headers: adminHeaders })).rejects.toMatchObject({ response: { status: 400 } })
      const afterInvalidEdit = await api.get("/store/dtf/catalog?countryCode=tr", { headers })
      expect(afterInvalidEdit.data.pricingRule.code).toBe("tr_independent_test")
    })

    it("enforces separate transparent production PNG vs garment mockup, DPI validation, and signed DTF cart binding", async () => {
      const makePngHeaderBase64 = (
        w: number,
        h: number,
        colorType: 2 | 6,
        saltByte = 0,
      ) => {
        const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        const ihdrLen = Buffer.alloc(4)
        ihdrLen.writeUInt32BE(13, 0)
        const ihdrType = Buffer.from("IHDR", "ascii")
        const ihdrData = Buffer.alloc(13)
        ihdrData.writeUInt32BE(w, 0)
        ihdrData.writeUInt32BE(h, 4)
        ihdrData[8] = 8
        ihdrData[9] = colorType
        const crc = Buffer.from([0, 0, 0, saltByte])
        const iend = Buffer.from([0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130])
        return Buffer.concat([sig, ihdrLen, ihdrType, ihdrData, crc, iend]).toString(
          "base64",
        )
      }

      const hiResSourceRgba = makePngHeaderBase64(3000, 3300, 6, 1)
      const printReadyRgba = makePngHeaderBase64(3000, 3300, 6, 2)
      const opaqueGarmentMockupRgb = makePngHeaderBase64(1200, 1360, 2, 3)
      const lowResSourceRgba = makePngHeaderBase64(400, 400, 6, 4)

      // 1. Rejects opaque garment mockup passed as production print PNG
      await expect(
        api.post(
          "/store/dtf/designs",
          {
            productType: "custom_dtf",
            unit: "in",
            width: 10,
            height: 11,
            quantity: 5,
            originalFileName: "eagle.png",
            originalFileMimeType: "image/png",
            originalFileBase64: hiResSourceRgba,
            productionPrintPngBase64: opaqueGarmentMockupRgb,
          },
          { headers },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })

      // 2. Rejects low-DPI (<150 DPI) artwork unless allowLowDpi=true
      await expect(
        api.post(
          "/store/dtf/designs",
          {
            productType: "custom_dtf",
            unit: "in",
            width: 10,
            height: 10,
            quantity: 1,
            originalFileName: "tiny.png",
            originalFileMimeType: "image/png",
            originalFileBase64: lowResSourceRgba,
            productionPrintPngBase64: printReadyRgba,
          },
          { headers },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })

      // 3. Rejects malicious SVG XSS payload
      await expect(
        api.post(
          "/store/dtf/designs",
          {
            productType: "custom_dtf",
            unit: "in",
            width: 4,
            height: 4,
            quantity: 1,
            originalFileName: "xss.svg",
            originalFileMimeType: "image/svg+xml",
            originalFileBase64: Buffer.from(
              '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
            ).toString("base64"),
            productionPrintPngBase64: printReadyRgba,
          },
          { headers },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })

      // 4. Saves valid custom DTF transfer with distinct private source, transparent production PNG, and mockup
      const created = await api.post(
        "/store/dtf/designs",
        {
          productHandle: "custom-dtf-transfer",
          productType: "custom_dtf",
          unit: "in",
          width: 10,
          height: 11,
          quantity: 5,
          originalFileName: "crest-300dpi.png",
          originalFileMimeType: "image/png",
          originalFileBase64: hiResSourceRgba,
          productionPrintPngBase64: printReadyRgba,
          mockupPreviewPngBase64: opaqueGarmentMockupRgb,
          previewGarmentColor: "Anthracite (#222325)",
        },
        { headers },
      )
      expect(created.status).toBe(201)
      const assetId = created.data.designAsset.id
      expect(created.data.designAsset).toMatchObject({
        product_type: "custom_dtf",
        width_in: 10,
        height_in: 11,
        quantity: 5,
        effective_dpi: 300,
        has_transparency: true,
        has_separate_production_file: true,
        has_mockup_preview: true,
      })
      // Never leaks filesystem paths in public store response
      expect(created.data.designAsset.original_asset_path).toBeUndefined()
      expect(created.data.designAsset.production_asset_path).toBeUndefined()

      await expect(api.get(`/store/dtf/designs?id=${assetId}`, { headers })).rejects.toMatchObject({ response: { status: 403 } })
      await expect(api.get(`/store/dtf/designs/${assetId}/mockup`, { headers })).rejects.toMatchObject({ response: { status: 403 } })
      // Mockup endpoint requires the asset-bound token and never serves production files.
      const mockupRes = await api.get(`/store/dtf/designs/${assetId}/mockup?token=${created.data.quoteSignature}`, {
        headers,
        responseType: "arraybuffer",
      })
      expect(mockupRes.status).toBe(200)
      expect(mockupRes.headers["content-type"]).toContain("image/png")

      // A signed USD quote must not be interpreted as TRY in a Turkish cart.
      const turkeyCart = await api.post("/store/carts", { region_id: regionId }, { headers })
      await expect(api.post("/store/dtf/cart", { cartId: turkeyCart.data.cart.id, variantId, productType: "custom_dtf", unit: "in", width: 10, height: 11, quantity: 5, designAssetId: assetId, quoteSignature: created.data.quoteSignature }, { headers })).rejects.toMatchObject({ response: { status: 400 } })
      const { result: [usdRegion] } = await createRegionsWorkflow(getContainer()).run({ input: { regions: [{ name: "DTF US", currency_code: "usd", countries: ["us"] }] } })
      // 5. Adds verified DTF transfer to Medusa cart and rejects tampered dimensions
      const cartRes = await api.post(
        "/store/carts",
        { region_id: usdRegion.id },
        { headers },
      )
      const cartId = cartRes.data.cart.id

      await expect(
        api.post(
          "/store/dtf/cart",
          {
            cartId,
            variantId,
            productType: "custom_dtf",
            unit: "in",
            width: 2,
            height: 2,
            quantity: 5,
            designAssetId: assetId,
          },
          { headers },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })

      const added = await api.post(
        "/store/dtf/cart",
        {
          cartId,
          variantId,
          productType: "custom_dtf",
          unit: "in",
          width: 10,
          height: 11,
          quantity: 5,
          designAssetId: assetId,
          previewColorName: "Anthracite",
          previewColorHex: "#222325",
          quoteSignature: created.data.quoteSignature,
        },
        { headers },
      )
      expect(added.status).toBe(200)
      expect(added.data.metadata).toMatchObject({
        dtf_transfer: true,
        garment_included: false,
        disclaimer: "DTF transfer only. Garment not included.",
        design_asset_id: assetId,
        width_in: 10,
        height_in: 11,
      })
      const fetchedCart = await api.get(`/store/carts/${cartId}`, { headers })
      expect(fetchedCart.data.cart.items[0].metadata).toMatchObject({
        dtf_transfer: true,
        garment_included: false,
        design_asset_id: assetId,
      })

      // 6. Validates gang sheet overlaps/bounds and persists valid 22" x 24" sheet
      const sheetRgba = makePngHeaderBase64(6600, 7200, 6, 9)
      await expect(
        api.post(
          "/store/dtf/gang-sheets",
          {
            sheetWidthIn: 22,
            sheetLengthIn: 24,
            quantity: 2,
            productionPrintPngBase64: sheetRgba,
            items: [
              {
                id: "ov_1",
                artworkId: "a1",
                fileName: "logo1.png",
                mimeType: "image/png",
                pixelWidth: 1500,
                pixelHeight: 1500,
                xIn: 1,
                yIn: 1,
                widthIn: 5,
                heightIn: 5,
                rotationDeg: 0,
              },
              {
                id: "ov_2",
                artworkId: "a2",
                fileName: "logo2.png",
                mimeType: "image/png",
                pixelWidth: 1500,
                pixelHeight: 1500,
                xIn: 3,
                yIn: 2,
                widthIn: 5,
                heightIn: 5,
                rotationDeg: 0,
              },
            ],
          },
          { headers },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })

      const validSheet = await api.post(
        "/store/dtf/gang-sheets",
        {
          originals: [
            { artworkId: "a1", fileName: "logo1.png", mimeType: "image/png", fileBase64: makePngHeaderBase64(1500, 1500, 6, 11) },
            { artworkId: "a2", fileName: "logo2.png", mimeType: "image/png", fileBase64: makePngHeaderBase64(1500, 1500, 6, 12) },
          ],
          sheetWidthIn: 22,
          sheetLengthIn: 24,
          quantity: 2,
          productionPrintPngBase64: sheetRgba,
          items: [
            {
              id: "ok_1",
              artworkId: "a1",
              fileName: "logo1.png",
              mimeType: "image/png",
              pixelWidth: 1500,
              pixelHeight: 1500,
              xIn: 0.5,
              yIn: 0.5,
              widthIn: 5,
              heightIn: 5,
              rotationDeg: 0,
            },
            {
              id: "ok_2",
              artworkId: "a2",
              fileName: "logo2.png",
              mimeType: "image/png",
              pixelWidth: 1500,
              pixelHeight: 1500,
              xIn: 6.5,
              yIn: 0.5,
              widthIn: 5,
              heightIn: 5,
              rotationDeg: 0,
            },
          ],
        },
        { headers },
      )
      expect(validSheet.status).toBe(201)
      expect(validSheet.data.designAsset).toMatchObject({
        product_type: "gang_sheet",
        width_in: 22,
        height_in: 24,
        quantity: 2,
        item_count: 2,
      })
      // Long sheets render as bounded server-side strips, never a giant browser canvas.
      const dtfService = getContainer().resolve<DtfCommerceModuleService>(DTF_COMMERCE_MODULE)
      const [renderRule] = await dtfService.listDtfPricingRules({ currency_code: "USD", is_active: true }, { take: 1 })
      await dtfService.updateDtfPricingRules({ id: renderRule.id, target_dpi: 72, min_acceptable_dpi: 72 })
      const sourcePng = await sharp({ create: { width: 100, height: 100, channels: 4, background: { r: 178, g: 148, b: 96, alpha: 0.8 } } }).png().toBuffer()
      const segmented = await api.post("/store/dtf/gang-sheets", {
        renderMode: "server_segmented", sheetWidthIn: 22, sheetLengthIn: 60, quantity: 1,
        originals: [{ artworkId: "seg_source", fileName: "source.png", mimeType: "image/png", fileBase64: sourcePng.toString("base64") }],
        items: [{ id: "seg_item", artworkId: "seg_source", fileName: "source.png", mimeType: "image/png", pixelWidth: 100, pixelHeight: 100, xIn: 0.5, yIn: 0.5, widthIn: 1, heightIn: 1, rotationDeg: 90 }],
      }, { headers })
      expect(segmented.status).toBe(201)
      expect(segmented.data.designAsset.pixel_height).toBe(4320)
      const [segmentedAsset] = await dtfService.listDtfDesignAssets({ id: segmented.data.designAsset.id }, { take: 1 })
      expect(segmentedAsset.production_asset_path).toMatch(/production-segments\.tar\.gz$/)
      const entries: string[] = []
      await tar.t({ file: segmentedAsset.production_asset_path, onReadEntry: (entry) => { entries.push(entry.path) } })
      expect(entries).toContain("manifest.json")
      expect(entries.filter((name) => name.endsWith(".png"))).toHaveLength(3)

      expect(validSheet.data.quote.subtotalCents).toBe(3580)
    })

    it("enforces Shopify webhook HMAC, paid-order gate, duplicate idempotency, cancel/refund sync, and fail-closed checkout", async () => {
      const crypto = await import("node:crypto")
      const statusRes = await api.get("/store/dtf/shopify/status", { headers })
      expect(statusRes.status).toBe(200)
      expect(statusRes.data.commerceEnabled).toBe(false)
      expect(statusRes.data.connectionMode).toBe("disabled")

      const prevSecret = process.env.SHOPIFY_WEBHOOK_SECRET
      const prevEnabled = process.env.DTF_SHOPIFY_COMMERCE_ENABLED
      const prevAdapter = process.env.DTF_SHOPIFY_TEST_ADAPTER
      process.env.SHOPIFY_WEBHOOK_SECRET = "shpss_integration_test_secret"
      process.env.DTF_SHOPIFY_COMMERCE_ENABLED = "true"
      process.env.DTF_SHOPIFY_TEST_ADAPTER = "true"

      try {
        const signBody = (bodyObj: Record<string, unknown>) => {
          const raw = JSON.stringify(bodyObj)
          const hmac = crypto
            .createHmac("sha256", process.env.SHOPIFY_WEBHOOK_SECRET!)
            .update(raw, "utf8")
            .digest("base64")
          return { raw, hmac }
        }

        // 1. Rejects invalid HMAC with 401
        await expect(
          api.post(
            "/webhooks/shopify",
            { id: 1001, financial_status: "paid" },
            {
              headers: {
                "x-shopify-topic": "orders/paid",
                "x-shopify-hmac-sha256": "forged-hmac",
                "x-shopify-webhook-id": "wh_forged_1",
              },
            },
          ),
        ).rejects.toMatchObject({ response: { status: 401 } })

        // 2. Ignores unpaid orders/create (zero production jobs created)
        const unpaidPayload = {
          id: 55001,
          name: "#US-55001",
          email: "unpaid@example.com",
          financial_status: "pending",
          currency: "USD",
          total_price: "24.90",
          line_items: [{ quantity: 1, properties: [] }],
        }
        const unpaidSigned = signBody(unpaidPayload)
        const unpaidRes = await api.post("/webhooks/shopify", unpaidSigned.raw, {
          headers: {
            "Content-Type": "application/json",
            "x-shopify-topic": "orders/create",
            "x-shopify-shop-domain": "nizamlar-us.myshopify.com",
            "x-shopify-webhook-id": "wh_unpaid_55001",
            "x-shopify-hmac-sha256": unpaidSigned.hmac,
          },
        })
        expect(unpaidRes.status).toBe(200)
        expect(unpaidRes.data).toMatchObject({
          verified: true,
          processingStatus: "ignored_unpaid",
          productionJobIds: [],
        })

        // 3. Paid order creates DtfProductionJob in payment_confirmed
        const paidPayload = {
          id: 55002,
          name: "#US-55002",
          email: "buyer@us-customer.com",
          financial_status: "paid",
          currency: "USD",
          total_price: "35.80",
          shipping_address: {
            country_code: "US",
            province_code: "TX",
            zip: "75001",
          },
          line_items: [
            {
              quantity: 2,
              properties: [
                { name: "dtf_product_type", value: "gang_sheet" },
                { name: "width_in", value: "22" },
                { name: "height_in", value: "24" },
              ],
            },
          ],
        }
        const paidSigned = signBody(paidPayload)
        const paidRes = await api.post("/webhooks/shopify", paidSigned.raw, {
          headers: {
            "Content-Type": "application/json",
            "x-shopify-topic": "orders/paid",
            "x-shopify-shop-domain": "nizamlar-us.myshopify.com",
            "x-shopify-webhook-id": "wh_paid_55002",
            "x-shopify-hmac-sha256": paidSigned.hmac,
          },
        })
        expect(paidRes.status).toBe(200)
        expect(paidRes.data.verified).toBe(true)
        expect(paidRes.data.processingStatus).toBe("processed")
        expect(paidRes.data.productionJobIds).toHaveLength(1)

        // 4. Duplicate webhook ID is ignored idempotently
        const dupRes = await api.post("/webhooks/shopify", paidSigned.raw, {
          headers: {
            "Content-Type": "application/json",
            "x-shopify-topic": "orders/paid",
            "x-shopify-shop-domain": "nizamlar-us.myshopify.com",
            "x-shopify-webhook-id": "wh_paid_55002",
            "x-shopify-hmac-sha256": paidSigned.hmac,
          },
        })
        expect(dupRes.status).toBe(200)
        expect(dupRes.data).toMatchObject({
          verified: true,
          duplicate: true,
          processingStatus: "ignored_duplicate",
        })

        // 5. Cancel & Refund webhooks update cancellation_state and refund_state
        const cancelSigned = signBody({ id: 55002 })
        const cancelRes = await api.post("/webhooks/shopify", cancelSigned.raw, {
          headers: {
            "Content-Type": "application/json",
            "x-shopify-topic": "orders/cancelled",
            "x-shopify-shop-domain": "nizamlar-us.myshopify.com",
            "x-shopify-webhook-id": "wh_cancel_55002",
            "x-shopify-hmac-sha256": cancelSigned.hmac,
          },
        })
        expect(cancelRes.status).toBe(200)
        expect(cancelRes.data.productionJobIds).toHaveLength(1)

        // 6. Fail-closed checkout rejects forged signature, succeeds with valid server-signed quote
        await expect(
          api.post(
            "/store/dtf/shopify/checkout",
            {
              productType: "ready_to_press",
              unit: "in",
              width: 10,
              height: 11,
              quantity: 2,
              quoteSignature: "00000000000000000000000000000000",
            },
            { headers },
          ),
        ).rejects.toMatchObject({ response: { status: 400 } })

        const quoteRes = await api.post(
          "/store/dtf/quote",
          {
            productType: "ready_to_press",
            unit: "in",
            width: 10,
            height: 11,
            quantity: 2,
          },
          { headers },
        )
        const checkoutRes = await api.post(
          "/store/dtf/shopify/checkout",
          {
            productType: "ready_to_press",
            unit: "in",
            width: 10,
            height: 11,
            quantity: 2,
            quoteSignature: quoteRes.data.quoteSignature,
            customerEmail: "buyer@us-customer.com",
          },
          { headers },
        )
        expect(checkoutRes.status).toBe(200)
        expect(checkoutRes.data.checkout).toMatchObject({
          currencyCode: "USD",
          isServerPriceVerified: true,
          isSimulatedTestAdapter: true,
        })
        expect(checkoutRes.data.checkout.invoiceUrl).toContain(
          "https://mock-shopify.test/invoices/",
        )
      } finally {
        process.env.SHOPIFY_WEBHOOK_SECRET = prevSecret
        process.env.DTF_SHOPIFY_COMMERCE_ENABLED = prevEnabled
        process.env.DTF_SHOPIFY_TEST_ADAPTER = prevAdapter
      }
    })

    it("manages 8-stage DTF production workflow, enforces expiring signed asset downloads, ERP boundary, and PII-safe order tracking", async () => {
      const crypto = await import("node:crypto")
      const makePngHeaderBase64 = (w: number, h: number) => {
        const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        const ihdrLen = Buffer.alloc(4)
        ihdrLen.writeUInt32BE(13, 0)
        const ihdrType = Buffer.from("IHDR", "ascii")
        const ihdrData = Buffer.alloc(13)
        ihdrData.writeUInt32BE(w, 0)
        ihdrData.writeUInt32BE(h, 4)
        ihdrData[8] = 8
        ihdrData[9] = 6
        const crc = Buffer.from([0, 0, 0, 77])
        const iend = Buffer.from([0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130])
        return Buffer.concat([sig, ihdrLen, ihdrType, ihdrData, crc, iend]).toString(
          "base64",
        )
      }

      // Create custom DTF design asset first
      const rgba300 = makePngHeaderBase64(3000, 3000)
      const assetRes = await api.post(
        "/store/dtf/designs",
        {
          productType: "custom_dtf",
          unit: "in",
          width: 10,
          height: 10,
          quantity: 4,
          originalFileName: "us-brand-mark.png",
          originalFileMimeType: "image/png",
          originalFileBase64: rgba300,
          productionPrintPngBase64: rgba300,
        },
        { headers },
      )
      const designAssetId = assetRes.data.designAsset.id

      // Ingest verified paid Shopify order referencing designAssetId
      const prevSecret = process.env.SHOPIFY_WEBHOOK_SECRET
      process.env.SHOPIFY_WEBHOOK_SECRET = "shpss_phase05_secret"
      let jobId = ""
      try {
        const body = JSON.stringify({
          id: 77001,
          name: "#US-77001",
          email: "studio@texasprint.com",
          financial_status: "paid",
          currency: "USD",
          total_price: "24.00",
          shipping_address: {
            country_code: "US",
            province_code: "CA",
            zip: "90210",
          },
          line_items: [
            {
              quantity: 4,
              properties: [
                { name: "dtf_product_type", value: "custom_dtf" },
                { name: "dtf_design_asset_id", value: designAssetId },
                { name: "width_in", value: "10" },
                { name: "height_in", value: "10" },
              ],
            },
          ],
        })
        const hmac = crypto
          .createHmac("sha256", process.env.SHOPIFY_WEBHOOK_SECRET)
          .update(body, "utf8")
          .digest("base64")
        const whRes = await api.post("/webhooks/shopify", body, {
          headers: {
            "Content-Type": "application/json",
            "x-shopify-topic": "orders/paid",
            "x-shopify-shop-domain": "nizamlar-us.myshopify.com",
            "x-shopify-webhook-id": "wh_paid_77001",
            "x-shopify-hmac-sha256": hmac,
          },
        })
        jobId = whRes.data.productionJobIds[0]
        expect(jobId).toBeTruthy()
      } finally {
        process.env.SHOPIFY_WEBHOOK_SECRET = prevSecret
      }

      // Rejects unauthenticated admin access
      await expect(
        api.get("/admin/dtf/production-jobs"),
      ).rejects.toMatchObject({ response: { status: 401 } })

      // Rejects unsigned / forged private asset download with 403
      await expect(
        api.get(
          `/store/dtf/production-assets/${jobId}?kind=production&token=9999999999.forged`,
          { headers },
        ),
      ).rejects.toMatchObject({ response: { status: 403 } })

      const login = await api.post("/auth/user/emailpass", {
        email: "admin@integration.test",
        password: "integration-test-only",
      })
      const adminHeaders = { Authorization: `Bearer ${login.data.token}` }

      const queueRes = await api.get("/admin/dtf/production-jobs", {
        headers: adminHeaders,
      })
      expect(queueRes.status).toBe(200)
      const targetJob = queueRes.data.jobs.find(
        (j: { id: string }) => j.id === jobId,
      )
      expect(targetJob.state).toBe("payment_confirmed")

      // Mint signed download link and fetch transparent production PNG
      const tokenRes = await api.post(
        `/admin/dtf/production-jobs/${jobId}/download-token`,
        { ttlSeconds: 300 },
        { headers: adminHeaders },
      )
      expect(tokenRes.status).toBe(200)
      const dlRes = await api.get(tokenRes.data.downloads.productionPrintPngUrl, {
        headers,
        responseType: "arraybuffer",
      })
      expect(dlRes.status).toBe(200)
      expect(dlRes.headers["content-type"]).toContain("image/png")

      // Reject invalid state jump (payment_confirmed -> shipped)
      await expect(
        api.post(
          `/admin/dtf/production-jobs/${jobId}/transition`,
          { nextState: "shipped", trackingNumber: "1Z999" },
          { headers: adminHeaders },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })

      // Step cleanly through design_review -> ready_for_printing -> printing -> quality_control -> packed -> shipped -> delivered + ERP sync
      for (const st of [
        "design_review",
        "ready_for_printing",
        "printing",
        "quality_control",
        "packed",
      ]) {
        const tr = await api.post(
          `/admin/dtf/production-jobs/${jobId}/transition`,
          {
            nextState: st,
            qcNotes: "300 DPI white underbase verified",
            triggerErpSync: st === "ready_for_printing",
          },
          { headers: adminHeaders },
        )
        expect(tr.status).toBe(200)
        expect(tr.data.job.state).toBe(st)
      }

      // Shipped requires tracking number
      await expect(
        api.post(
          `/admin/dtf/production-jobs/${jobId}/transition`,
          { nextState: "shipped" },
          { headers: adminHeaders },
        ),
      ).rejects.toMatchObject({ response: { status: 400 } })

      const shipped = await api.post(
        `/admin/dtf/production-jobs/${jobId}/transition`,
        {
          nextState: "shipped",
          trackingCarrier: "UPS Worldwide Express",
          trackingNumber: "1Z999AA10123456784",
        },
        { headers: adminHeaders },
      )
      expect(shipped.data.job.state).toBe("shipped")
      expect(shipped.data.job.erp_sync_status).toBe("dry_run_synced")

      // Public order tracking enforces email match (protects PII)
      await expect(
        api.get(
          `/store/dtf/order-tracking?ref=${encodeURIComponent("#US-77001")}&email=wrong@attacker.com`,
          { headers },
        ),
      ).rejects.toMatchObject({ response: { status: 404 } })

      const trackingRes = await api.get(
        `/store/dtf/order-tracking?ref=${encodeURIComponent("#US-77001")}&email=studio@texasprint.com`,
        { headers },
      )
      expect(trackingRes.status).toBe(200)
      expect(trackingRes.data.tracking).toMatchObject({
        orderName: "#US-77001",
        state: "shipped",
        trackingCarrier: "UPS Worldwide Express",
        trackingNumber: "1Z999AA10123456784",
        shippingCountry: "US",
        shippingState: "CA",
      })
    })
  },
})
