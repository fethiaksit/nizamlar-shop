import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, ProductStatus } from "@medusajs/framework/utils"
import { createProductsWorkflow, createInventoryLevelsWorkflow, updateProductsWorkflow } from "@medusajs/medusa/core-flows"
import { randomUUID } from "node:crypto"
import { pgPool } from "../../../../lib/db"
import { notifyStorefrontSync } from "../../../../lib/storefront-sync"

export const GET = async (_req: MedusaRequest, res: MedusaResponse) => {
  try {
    const productsQuery = `
      SELECT 
        p.id,
        p.title,
        p.description,
        p.thumbnail,
        p.handle,
        p.status,
        p.created_at,
        p.updated_at
      FROM product p
      WHERE p.deleted_at IS NULL
      ORDER BY p.created_at DESC;
    `
    const productsRes = await pgPool.query(productsQuery)
    const products = productsRes.rows

    // Get variants, prices and inventory for each product
    const variantsQuery = `
      SELECT 
        pv.id as variant_id,
        pv.product_id,
        pv.title as variant_title,
        pv.sku,
        pv.manage_inventory,
        pr.id as price_id,
        pr.currency_code,
        pr.amount as price_amount,
        COALESCE(il.stocked_quantity::numeric, 0) as stock_quantity
      FROM product_variant pv
      LEFT JOIN product_variant_price_set pvps ON pv.id = pvps.variant_id
      LEFT JOIN price pr ON pvps.price_set_id = pr.price_set_id AND pr.currency_code = 'try'
      LEFT JOIN product_variant_inventory_item pvii ON pv.id = pvii.variant_id
      LEFT JOIN inventory_level il ON pvii.inventory_item_id = il.inventory_item_id
      WHERE pv.deleted_at IS NULL
      ORDER BY pv.created_at ASC;
    `
    const variantsRes = await pgPool.query(variantsQuery)
    const allVariants = variantsRes.rows

    const variantMap = new Map<string, any[]>()
    for (const v of allVariants) {
      if (!variantMap.has(v.product_id)) {
        variantMap.set(v.product_id, [])
      }
      variantMap.get(v.product_id)!.push({
        id: v.variant_id,
        title: v.variant_title,
        sku: v.sku,
        priceTRY: v.price_amount ? Number(v.price_amount) : null,
        stock: Number(v.stock_quantity || 0),
        manageInventory: v.manage_inventory,
      })
    }

    const result = products.map((prod) => {
      const vars = variantMap.get(prod.id) || []
      const tryPrices = vars
        .map((v) => v.priceTRY)
        .filter((p): p is number => p !== null && !isNaN(p))
      
      const minPrice = tryPrices.length ? Math.min(...tryPrices) : 0
      const maxPrice = tryPrices.length ? Math.max(...tryPrices) : 0
      const totalStock = vars.reduce((sum, v) => sum + (v.stock || 0), 0)

      return {
        id: prod.id,
        title: prod.title,
        description: prod.description || "",
        thumbnail: prod.thumbnail || "",
        handle: prod.handle,
        status: prod.status, // "published" | "draft"
        priceTRY: minPrice,
        priceMinTRY: minPrice,
        priceMaxTRY: maxPrice,
        hasVariablePrice: minPrice !== maxPrice,
        totalStock,
        variantsCount: vars.length,
        variants: vars,
        updatedAt: prod.updated_at,
      }
    })

    return res.json({ products: result })
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Ürünler listelenirken hata oluştu" })
  }
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  try {
    const body = req.body as any

    // Hızlı Fiyat Güncelleme
    if (body.action === "update_price") {
      const { productId, newPrice, variantId } = body
      if (!productId || typeof newPrice !== "number" || newPrice < 0) {
        return res.status(400).json({ error: "Geçerli bir ürün ve fiyat girilmelidir." })
      }

      let updateQuery: string
      let params: any[]

      if (variantId) {
        // Tekil varyant fiyatını güncelle
        updateQuery = `
          UPDATE price pr
          SET amount = $1::numeric, 
              raw_amount = jsonb_build_object('value', $1::text, 'precision', 20),
              updated_at = NOW()
          FROM product_variant_price_set pvps
          WHERE pr.price_set_id = pvps.price_set_id
            AND pvps.variant_id = $2
            AND pr.currency_code = 'try';
        `
        params = [String(newPrice), variantId]
      } else {
        // Ürünün tüm varyantlarının TRY fiyatını güncelle
        updateQuery = `
          UPDATE price pr
          SET amount = $1::numeric, 
              raw_amount = jsonb_build_object('value', $1::text, 'precision', 20),
              updated_at = NOW()
          FROM product_variant_price_set pvps
          JOIN product_variant pv ON pvps.variant_id = pv.id
          WHERE pr.price_set_id = pvps.price_set_id
            AND pv.product_id = $2
            AND pr.currency_code = 'try';
        `
        params = [String(newPrice), productId]
      }

      const updateRes = await pgPool.query(updateQuery, params)

      // Eğer henüz TRY fiyat kaydı yoksa ekleyelim
      if (updateRes.rowCount === 0) {
        const psetsQuery = `
          SELECT pvps.price_set_id 
          FROM product_variant_price_set pvps
          JOIN product_variant pv ON pvps.variant_id = pv.id
          WHERE pv.product_id = $1 ${variantId ? "AND pv.id = $2" : ""};
        `
        const psetsRes = await pgPool.query(psetsQuery, variantId ? [productId, variantId] : [productId])
        if (!psetsRes.rows.length) {
          return res.status(409).json({ error: "Ürün varyantı veya fiyat bağlantısı eksik. Standart Ürünler ekranından onarın." })
        }
        for (const row of psetsRes.rows) {
          await pgPool.query(
            `
            INSERT INTO price (id, price_set_id, currency_code, amount, raw_amount, rules_count, created_at, updated_at)
            VALUES ($1, $2, 'try', $3, jsonb_build_object('value', $3::text, 'precision', 20), 0, NOW(), NOW())
            ON CONFLICT DO NOTHING;
            `,
            [`price_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`, row.price_set_id, newPrice]
          )
        }
      }

      await pgPool.query(`UPDATE product SET updated_at = NOW() WHERE id = $1;`, [productId])

      // Storefront önbelleğini anında geçersiz kıl (anında senkronizasyon)
      const pHandleRes = await pgPool.query(`SELECT handle FROM product WHERE id = $1`, [productId])
      const prodHandle = pHandleRes.rows[0]?.handle
      await notifyStorefrontSync({ productId, handle: prodHandle })

      return res.json({
        success: true,
        message: "Fiyat başarıyla güncellendi.",
        productId,
        newPrice,
      })
    }

    // Use Medusa workflows so sales-channel, shipping, price and inventory
    // links and product events are created by the commerce modules.
    const { title, description, thumbnail, priceTRY, stockQuantity, status } = body
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ error: "Ürün adı zorunludur." })
    }
    if (typeof priceTRY !== "number" || !Number.isFinite(priceTRY) || priceTRY < 0 ||
        !Number.isSafeInteger(stockQuantity) || stockQuantity < 0) {
      return res.status(400).json({ error: "Geçerli satış fiyatı ve stok adedi girin." })
    }
    if (status !== "draft" && status !== "published" && status !== undefined) {
      return res.status(400).json({ error: "Geçersiz ürün durumu." })
    }
    const handle = title.trim().toLocaleLowerCase("tr-TR")
      .replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `urun-${randomUUID().slice(0, 8)}`

    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data: stores } = await query.graph({
      entity: "store", fields: ["id", "default_sales_channel_id"],
    })
    const channelId = stores[0]?.default_sales_channel_id
    if (!channelId) {
      return res.status(409).json({ error: "Varsayılan satış kanalı bulunamadı." })
    }
    const { data: channels } = await query.graph({
      entity: "sales_channel", fields: ["id", "stock_locations.id", "stock_locations.name"],
      filters: { id: channelId },
    })
    const locations = (channels[0] as unknown as {
      stock_locations?: { id: string; name?: string }[]
    })?.stock_locations || []
    const namedLocations = locations.filter((location) => location.name?.toLowerCase().includes("nizamlar"))
    const location = locations.length === 1 ? locations[0] : namedLocations.length === 1 ? namedLocations[0] : undefined
    if (!location) {
      return res.status(409).json({ error: "Satış kanalına ait tek bir stok konumu belirlenemedi. Ayarlar → Konumlar bölümünü kontrol edin." })
    }
    const { data: profiles } = await query.graph({
      entity: "shipping_profile", fields: ["id", "type"],
    })
    const defaults = profiles.filter((profile) => profile.type === "default")
    const profile = defaults.length === 1 ? defaults[0] : profiles.length === 1 ? profiles[0] : undefined
    if (!profile) {
      return res.status(409).json({ error: "Varsayılan kargo profili bulunamadı." })
    }
    const existing = await pgPool.query(
      "SELECT id FROM product WHERE handle = $1 AND deleted_at IS NULL",
      [handle]
    )
    if (existing.rowCount) {
      return res.status(409).json({ error: "Bu ürün adresi zaten mevcut. Ürün adını değiştirin veya var olan ürünü düzenleyin." })
    }

    // Draft until inventory is set; a failed second workflow must never leave
    // a partially configured published item.
    const { result: products } = await createProductsWorkflow(req.scope).run({
      input: { products: [{
        title: title.trim(),
        handle,
        description: typeof description === "string" ? description : "",
        thumbnail: typeof thumbnail === "string" && thumbnail ? thumbnail : undefined,
        images: typeof thumbnail === "string" && thumbnail ? [{ url: thumbnail }] : [],
        status: ProductStatus.DRAFT,
        shipping_profile_id: profile.id,
        sales_channels: [{ id: channelId }],
        options: [{ title: "Seçenek", values: ["Standart"] }],
        variants: [{
          title: "Standart",
          sku: `SKU-${randomUUID().slice(0, 12)}`,
          manage_inventory: true,
          options: { "Seçenek": "Standart" },
          prices: [{ currency_code: "try", amount: priceTRY }],
        }],
      }] },
    })
    const product = products[0]
    try {
      const { data: created } = await query.graph({
        entity: "product", fields: ["id", "variants.inventory_items.inventory.id"],
        filters: { id: product.id },
      })
      const variants = (created[0] as unknown as {
        variants?: { inventory_items?: { inventory?: { id: string } }[] }[]
      })?.variants || []
      const inventoryIds = [...new Set(variants.flatMap((variant) =>
        (variant.inventory_items || []).flatMap((item) => item.inventory?.id ? [item.inventory.id] : [])
      ))]
      if (inventoryIds.length !== 1) {
        throw new Error("Varyant envanter bağlantısı doğrulanamadı.")
      }
      await createInventoryLevelsWorkflow(req.scope).run({
        input: { inventory_levels: [{
          inventory_item_id: inventoryIds[0],
          location_id: location.id,
          stocked_quantity: stockQuantity,
        }] },
      })
      if (status !== "draft") {
        await updateProductsWorkflow(req.scope).run({
          input: { products: [{ id: product.id, status: ProductStatus.PUBLISHED }] },
        })
      }
    } catch (error) {
      console.error("[QuickProducts] Product remains draft", product.id, error)
      return res.status(500).json({
        error: "Ürün taslak olarak oluşturuldu; stok veya yayınlama tamamlanamadı. Ürünü standart Ürünler ekranından kontrol edin.",
        productId: product.id,
      })
    }
    await notifyStorefrontSync({ productId: product.id, handle })
    return res.status(201).json({
      success: true,
      message: "Ürün başarıyla oluşturuldu.",
      product: { id: product.id, title: title.trim(), handle, priceTRY, totalStock: stockQuantity },
    })
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "İşlem sırasında hata oluştu" })
  }
}
