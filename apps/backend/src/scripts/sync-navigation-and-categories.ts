import { Client } from "pg"

const NAVIGATION_ITEMS = [
  { title: "Ana Sayfa", title_en: "Home", href: "/" },
  { title: "DTF Baskı", title_en: "DTF Printing", href: "/dtf" },
  {
    title: "Gang Sheet Oluşturucu",
    title_en: "Gang Sheet Builder",
    href: "/gang-sheet-builder",
  },
  { title: "Hazır Dosya Yükle", title_en: "Upload Ready File", href: "/dtf/upload" },
  {
    title: "Özel Ölçü DTF Baskı",
    title_en: "Custom Size DTF",
    href: "/dtf/upload?mode=custom",
  },
  {
    title: "Hazır DTF Transferler",
    title_en: "Ready DTF Transfers",
    href: "/dtf/ready-transfers",
  },
  { title: "Toptan DTF", title_en: "Wholesale DTF", href: "/dtf/wholesale" },
  { title: "Tekstil", title_en: "Textiles", href: "/textiles" },
  { title: "Nasıl Uygulanır?", title_en: "How to Apply", href: "/how-to-apply" },
  { title: "Sipariş Takibi", title_en: "Track Order", href: "/order-tracking" },
  { title: "İletişim", title_en: "Contact", href: "/contact" },
]

const FOOTER_COLUMNS = [
  {
    title: "DTF Baskı",
    title_en: "DTF Printing",
    links: [
      {
        title: "Gang Sheet Oluşturucu",
        title_en: "Gang Sheet Builder",
        href: "/gang-sheet-builder",
      },
      {
        title: "Hazır Dosya Yükle",
        title_en: "Upload Ready File",
        href: "/dtf/upload",
      },
      {
        title: "Özel Ölçü DTF Baskı",
        title_en: "Custom Size DTF",
        href: "/dtf/upload?mode=custom",
      },
      {
        title: "Hazır DTF Transferler",
        title_en: "Ready DTF Transfers",
        href: "/dtf/ready-transfers",
      },
      { title: "Toptan DTF", title_en: "Wholesale DTF", href: "/dtf/wholesale" },
    ],
  },
  {
    title: "Tekstil",
    title_en: "Textiles",
    links: [
      { title: "Tişörtler", title_en: "T-Shirts", href: "/categories/shirts" },
      {
        title: "Sweatshirtler",
        title_en: "Sweatshirts",
        href: "/categories/sweatshirts",
      },
      { title: "Pantolonlar", title_en: "Pants", href: "/categories/pants" },
      { title: "Koleksiyonlar", title_en: "Collections", href: "/store" },
      {
        title: "3D Tasarım Stüdyosu",
        title_en: "3D Design Studio",
        href: "/textiles#tshirt3d-experience",
      },
    ],
  },
  {
    title: "Müşteri Hizmetleri",
    title_en: "Customer Care",
    links: [
      {
        title: "Sipariş Takibi",
        title_en: "Track Order",
        href: "/order-tracking",
      },
      {
        title: "Uygulama Rehberi",
        title_en: "Application Guide",
        href: "/how-to-apply",
      },
      { title: "Teslimat", title_en: "Shipping", href: "/shipping" },
      { title: "İade Koşulları", title_en: "Returns", href: "/returns" },
      { title: "İletişim", title_en: "Contact", href: "/contact" },
      { title: "Hesabım", title_en: "My Account", href: "/account" },
    ],
  },
  {
    title: "Yasal",
    title_en: "Legal",
    links: [
      { title: "Satış Koşulları", title_en: "Terms of Sale", href: "/terms" },
      {
        title: "Gizlilik Politikası",
        title_en: "Privacy Policy",
        href: "/privacy",
      },
    ],
  },
]

const CATEGORY_LOCALIZATIONS = [
  {
    handle: "shirts",
    name: "Tişörtler",
    description:
      "240 GSM %100 pamuk penye oversize ve klasik kesim baskıya uygun tişört koleksiyonu.",
    metadata: {
      translations: {
        tr: {
          name: "Tişörtler",
          description:
            "240 GSM %100 pamuk penye oversize ve klasik kesim baskıya uygun tişört koleksiyonu.",
        },
        en: {
          name: "T-Shirts",
          description:
            "Heavyweight 240 GSM 100% combed cotton t-shirts engineered for premium print quality.",
        },
      },
    },
    productHandles: ["premium-oversize-penye-t-shirt"],
  },
  {
    handle: "sweatshirts",
    name: "Sweatshirtler",
    description:
      "320–340 GSM 3 iplik şardonlu kapüşonlu hoodie, crewneck sweatshirt ve triko kazaklar.",
    metadata: {
      translations: {
        tr: {
          name: "Sweatshirtler",
          description:
            "320–340 GSM 3 iplik şardonlu kapüşonlu hoodie, crewneck sweatshirt ve triko kazaklar.",
        },
        en: {
          name: "Sweatshirts",
          description:
            "Heavyweight 3-thread fleece hoodies, crewneck sweatshirts, and cotton knitwear.",
        },
      },
    },
    productHandles: [
      "ozel-baskili-kapusonlu-sweatshirt-hoodie",
      "nizamlar-signature-sweatshirt",
      "nizamlar-essential-kazak",
    ],
  },
  {
    handle: "pants",
    name: "Pantolonlar",
    description: "Konforlu kesim eşofman altı ve günlük alt giyim tekstil ürünleri.",
    metadata: {
      translations: {
        tr: {
          name: "Pantolonlar",
          description:
            "Konforlu kesim eşofman altı ve günlük alt giyim tekstil ürünleri.",
        },
        en: {
          name: "Pants",
          description: "Relaxed-fit sweatpants and everyday bottomwear essentials.",
        },
      },
    },
    productHandles: [],
  },
  {
    handle: "merch",
    name: "Aksesuar & Tekstil",
    description:
      "320 GSM ham kanvas bez çanta, şort ve kurumsal tekstil aksesuarları.",
    metadata: {
      translations: {
        tr: {
          name: "Aksesuar & Tekstil",
          description:
            "320 GSM ham kanvas bez çanta, şort ve kurumsal tekstil aksesuarları.",
        },
        en: {
          name: "Merch & Accessories",
          description:
            "320 GSM canvas tote bags, shorts, and custom promotional textile goods.",
        },
      },
    },
    productHandles: ["ozel-baskili-kanvas-bez-canta"],
  },
]

export async function syncNavigationAndCategories() {
  const connectionString =
    process.env.DATABASE_URL ||
    "postgres://medusa:medusa_dev_password@localhost:5434/nizamlar_shop"

  const pg = new Client({ connectionString })
  await pg.connect()

  try {
    await pg.query(
      `
      UPDATE site_settings
      SET
        site_title = 'Nizamlar Baskı',
        tagline = 'Profesyonel DTF transfer baskı ve tekstil çözümleri.',
        navigation_items = $1::jsonb,
        footer_columns = $2::jsonb,
        is_published = true,
        updated_at = NOW()
      WHERE id = 'default';
      `,
      [JSON.stringify(NAVIGATION_ITEMS), JSON.stringify(FOOTER_COLUMNS)]
    )

    for (const cat of CATEGORY_LOCALIZATIONS) {
      const catRes = await pg.query(
        `
        UPDATE product_category
        SET
          name = $1,
          description = $2,
          metadata = COALESCE(metadata, '{}'::jsonb) || $3::jsonb,
          updated_at = NOW()
        WHERE handle = $4 AND deleted_at IS NULL
        RETURNING id;
        `,
        [cat.name, cat.description, JSON.stringify(cat.metadata), cat.handle]
      )

      const categoryId = catRes.rows[0]?.id
      if (categoryId && cat.productHandles.length > 0) {
        const prodRes = await pg.query(
          `SELECT id FROM product WHERE handle = ANY($1::text[]) AND deleted_at IS NULL;`,
          [cat.productHandles]
        )
        for (const prod of prodRes.rows) {
          await pg.query(
            `
            INSERT INTO product_category_product (product_id, product_category_id)
            VALUES ($1, $2)
            ON CONFLICT DO NOTHING;
            `,
            [prod.id, categoryId]
          )
        }
      }
    }

    console.log("Synced DTF navigation settings and localized Medusa categories.")
  } finally {
    await pg.end()
  }
}

if (require.main === module) {
  syncNavigationAndCategories()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Failed to sync navigation and categories:", err)
      process.exit(1)
    })
}
