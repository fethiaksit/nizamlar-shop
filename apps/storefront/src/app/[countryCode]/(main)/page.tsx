import { getSiteContent } from "@lib/data/site-content"
import { listProducts } from "@lib/data/products"
import type { Metadata } from "next"
import { getTranslation } from "@lib/i18n/server"
import { fetchDtfCatalog } from "@lib/data/dtf"
import Link from "@modules/common/components/localized-client-link"
import TransferFilm from "@modules/dtf-first/film"
import HomeBrandExperience from "@modules/clothes-rack/home-brand-experience"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ countryCode: string }> }): Promise<Metadata> {
  const { countryCode } = await params
  const { t } = await getTranslation(countryCode)
  return { title: `${t("dtfHeading")} | Nizamlar DTF`, description: t("dtfDescription") }
}

export default async function Home({ params }: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await params
  const { t } = await getTranslation(countryCode)
  const [catalog, siteContent, productResult] = await Promise.all([
    fetchDtfCatalog(countryCode), getSiteContent().catch(() => null),
    listProducts({ countryCode, queryParams: { limit: 100 } }).catch(() => ({ response: { products: [] } })),
  ])
  const banner = siteContent?.sections.find((section) => section.name === "dtf-first-hero" && section.is_active)
  const managedHero = siteContent?.slides.find((slide) => slide.is_active && slide.is_published && (slide.cta_href.startsWith("/gang-sheet-builder") || slide.cta_href.startsWith("/dtf")))
  const bannerImage = typeof banner?.config?.image_url === "string" ? banner.config.image_url : managedHero?.image_url || null
  const transfers = productResult.response.products.filter((product) => product.metadata?.dtf_product_type === "ready_to_press" || product.metadata?.dtf_product_type === "dtf_bundle").slice(0, 6)
  // Until regional tariffs exist, USD must never be presented as Turkish pricing.
  const pricing = catalog?.pricingRule
  const options = [
    { title: "gangSheetBuilder", body: "dtfGangBody", href: "/gang-sheet-builder", mark: "01" },
    { title: "dtfMeter", body: "dtfMeterBody", href: "/dtf/upload", mark: "02" },
    { title: "dtfReady", body: "dtfReadyBody", href: "/dtf/ready-transfers", mark: "03" },
    { title: "dtfWholesale", body: "dtfWholesaleBody", href: "/dtf/wholesale", mark: "04" },
  ] as const
  return (
    <main data-testid="dtf-first-home" className="bg-[#FAF9F6] text-[#222325]">
      <section className="bg-[#222325] text-[#FAF9F6]">
        <div className="content-container grid lg:grid-cols-2 gap-8 items-center py-12 sm:py-16">
          <div>
            <p className="text-[#B29460] text-xs font-bold tracking-[.25em] mb-5">NIZAMLAR / DTF TRANSFER</p>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.08] max-w-xl">{t("dtfHeading")}</h1>
            <p className="text-white/70 mt-6 max-w-lg leading-relaxed">{t("dtfDescription")}</p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link href="/gang-sheet-builder" data-testid="dtf-hero-create" className="rounded-md bg-[#B29460] px-5 py-3 text-[#222325] font-bold text-sm">{t("dtfCreate")} →</Link>
              <Link href="/dtf/upload" data-testid="dtf-hero-upload" className="rounded-md border border-white/30 px-5 py-3 font-semibold text-sm">{t("dtfUpload")}</Link>
            </div>
            <p className="text-xs text-white/60 mt-6">{t("transferOnly")}</p>
          </div>
          <figure className="min-w-0">{bannerImage ? <img src={bannerImage} alt={managedHero?.image_alt || banner?.title || t("dtfPrint")} className="w-full h-80 object-contain" /> : <TransferFilm />}<figcaption className="text-center text-[10px] text-white/50 mt-2">{bannerImage ? banner?.subtitle || managedHero?.image_alt : t("dtfVisualCaption")}</figcaption></figure>
        </div>
      </section>
      <section data-testid="dtf-sales-options" className="content-container py-10 grid sm:grid-cols-2 xl:grid-cols-4 gap-5" aria-label={t("dtfPrint")}>
        {options.map((option) => <article key={option.mark} className="border border-[#B29460]/30 rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between text-[#B29460] text-xs font-bold"><span>{option.mark} / DTF</span><span aria-hidden="true">↗</span></div>
          <TransferFilm compact />
          <h2 className="text-xl font-bold mt-4">{t(option.title)}</h2><p className="text-sm text-[#49372E] mt-3 flex-1">{t(option.body)}</p>
          <Link href={option.href} className="font-bold text-sm mt-5 underline underline-offset-4">{t("dtfOrder")} →</Link>
        </article>)}
      </section>
      <HomeBrandExperience countryCode={countryCode} />
      <section className="content-container py-10 border-t border-[#B29460]/20">
        <h2 className="text-2xl font-bold">{t("dtfReady")}</h2>
        {transfers.length ? <div className="grid grid-cols-2 lg:grid-cols-3 gap-5 mt-6">{transfers.map((product) => <Link key={product.id} href={`/products/${product.handle}`} className="block border border-[#B29460]/20 rounded-lg p-4">{product.thumbnail && <img src={product.thumbnail} alt={product.title || ""} className="aspect-square w-full object-contain" />}<h3 className="font-bold mt-3">{product.title}</h3></Link>)}</div> : <p className="text-sm text-[#49372E] mt-4">{t("dtfReadyBody")}</p>}
        <Link href="/dtf/ready-transfers" className="inline-block mt-5 text-sm font-bold underline">{t("dtfReady")} →</Link>
      </section>
      <section className="content-container py-10 border-t border-[#B29460]/20">
        <h2 className="text-2xl sm:text-3xl font-bold">{t("dtfOrders")}</h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-7">{(["dtfStep1", "dtfStep2", "dtfStep3", "dtfStep4"] as const).map((key, i) => <li key={key} className="flex gap-3 items-center"><span className="text-[#B29460] font-bold text-3xl">0{i + 1}</span><span className="text-sm font-semibold">{t(key)}</span></li>)}</ol>
      </section>
      <section className="content-container py-10 grid md:grid-cols-2 gap-8 border-t border-[#B29460]/20">
        <div><h2 className="text-2xl font-bold">{t("dtfPriceTitle")}</h2>
          {pricing ? <table className="w-full text-sm mt-5"><caption className="text-left text-[#49372E] mb-3">{countryCode === "tr" ? `${(pricing.gang_sheet_width_in * 2.54).toFixed(2)} cm` : `${pricing.gang_sheet_width_in} in`} / {pricing.currency_code}</caption><tbody>{pricing.currency_code === "TRY" ? (pricing.meter_tiers || []).map((tier) => <tr key={tier.min_meters} className="border-b border-[#B29460]/20"><th scope="row" className="py-3 text-left font-medium">{tier.min_meters}+ m</th><td className="text-right">{new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(tier.price_per_meter_cents / 100)} / m</td></tr>) : pricing.gang_sheet_lengths.map((tier) => <tr key={tier.length_in} className="border-b border-[#B29460]/20"><th scope="row" className="py-3 text-left font-medium">{tier.length_in} in</th><td className="text-right">{new Intl.NumberFormat("en-US", { style: "currency", currency: pricing.currency_code }).format(tier.price_cents / 100)}</td></tr>)}</tbody></table> : <p className="mt-4 text-sm text-[#49372E]">{t("dtfPricePending")}</p>}
        </div>
        <div className="bg-[#49372E] text-[#FAF9F6] rounded-lg p-7"><h2 className="text-2xl font-bold">{t("dtfWholesale")}</h2><p className="text-sm leading-relaxed mt-4 text-white/80">{t("dtfWholesaleBody")}</p><Link href="/dtf/wholesale" className="inline-block mt-6 text-[#B29460] font-bold">{t("dtfQuote")} →</Link></div>
      </section>
      <section className="content-container py-10 border-t border-[#B29460]/20"><h2 className="text-2xl font-bold">{t("dtfQuality")}</h2><p className="text-[#49372E] mt-4 max-w-3xl leading-relaxed">{t("dtfQualityBody")}</p><Link href="/how-to-apply" className="inline-block mt-5 font-bold underline">{t("howToApply")} →</Link></section>
      <section className="content-container py-10 border-t border-[#B29460]/20"><h2 className="text-2xl font-bold mb-5">{t("faq")}</h2>{([1, 2, 3] as const).map((i) => <details key={i} className="border-b border-[#B29460]/20 py-4"><summary className="font-semibold cursor-pointer">{t(`dtfFaq${i}`)}</summary><p className="text-sm text-[#49372E] mt-3 max-w-3xl">{t(`dtfFaq${i}Body`)}</p></details>)}</section>
      <section className="bg-[#eeeae2] mt-4"><div className="content-container py-10 flex flex-wrap gap-5 items-center justify-between"><div><h2 className="text-2xl font-bold">{t("dtfTextiles")}</h2><p className="text-sm text-[#49372E] mt-2">{t("dtfTextileBody")}</p></div><Link href="/textiles" data-testid="dtf-textiles-link" className="border border-[#49372E] rounded px-5 py-3 text-sm font-bold">{t("homeCollection")} →</Link></div></section>
    </main>
  )
}
