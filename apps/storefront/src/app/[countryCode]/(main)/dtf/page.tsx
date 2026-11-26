import { fetchDtfCatalog } from "@lib/data/dtf"
import { listProducts } from "@lib/data/products"
import { getTranslation } from "@lib/i18n/server"
import Link from "@modules/common/components/localized-client-link"
export default async function DtfCatalog({ params }: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await params
  const { t, locale } = await getTranslation(countryCode)
  const [catalog, result] = await Promise.all([fetchDtfCatalog(countryCode), listProducts({ countryCode, queryParams: { limit: 100 } }).catch(() => ({ response: { products: [] } }))])
  return <main className="content-container py-12"><p className="text-xs tracking-widest text-[#B29460] font-bold">NIZAMLAR / DTF</p><h1 className="text-4xl font-bold mt-3">{t("dtfReady")}</h1><p className="mt-4 text-sm">{t("transferOnly")}</p><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">{catalog?.products.filter((p) => p.product_type === "ready_to_press" || p.product_type === "dtf_bundle").map((spec) => {
    const product = result.response.products.find((p) => p.handle === spec.handle)
    return <article key={spec.id} className="border border-[#B29460]/30 rounded-lg p-5">{product?.thumbnail && <img src={product.thumbnail} alt={product.title || ""} className="aspect-square object-contain w-full mb-4" />}<h2 className="text-xl font-bold">{locale === "tr" ? spec.title_tr || spec.title_en : spec.title_en}</h2><p className="text-sm mt-3 text-[#49372E]">{locale === "tr" ? spec.description_tr || spec.description_en : spec.description_en}</p><Link href={product?.handle ? `/products/${product.handle}` : "/contact"} className="inline-block font-bold text-sm mt-5 underline">{product ? t("dtfOrder") : t("dtfQuote")} →</Link></article>
  })}</div><div className="mt-10 flex flex-wrap gap-5"><Link href="/gang-sheet-builder" className="font-bold underline">{t("gangSheetBuilder")}</Link><Link href="/dtf/upload" className="font-bold underline">{t("dtfUpload")}</Link></div></main>
}
