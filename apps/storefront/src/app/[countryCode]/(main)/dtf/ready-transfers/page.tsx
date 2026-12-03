import { fetchDtfCatalog } from "@lib/data/dtf"
import { listProducts } from "@lib/data/products"
import { getTranslation } from "@lib/i18n/server"
import Link from "@modules/common/components/localized-client-link"
import TransferFilm from "@modules/dtf-first/film"
import type { Metadata } from "next"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await params
  const { t } = await getTranslation(countryCode)
  return {
    title: `${t("dtfReady")} | Nizamlar Baskı`,
    description: t("dtfReadyBody"),
  }
}

export default async function ReadyDtfTransfersPage({
  params,
  searchParams,
}: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ type?: string }>
}) {
  const { countryCode } = await params
  const { type } = await searchParams
  const { t, locale } = await getTranslation(countryCode)
  const isTr = locale === "tr"

  const [catalog, result] = await Promise.all([
    fetchDtfCatalog(countryCode),
    listProducts({ countryCode, queryParams: { limit: 100 } }).catch(() => ({
      response: { products: [] },
    })),
  ])

  const activeFilter =
    type === "ready_to_press" || type === "dtf_bundle" ? type : "all"

  const allReadySpecs = (catalog?.products || []).filter(
    (p) => p.product_type === "ready_to_press" || p.product_type === "dtf_bundle"
  )
  const filteredSpecs =
    activeFilter === "all"
      ? allReadySpecs
      : allReadySpecs.filter((p) => p.product_type === activeFilter)

  const filterTabs = [
    {
      key: "all",
      href: "/dtf/ready-transfers",
      label: isTr ? "Tüm Hazır Transferler" : "All Ready Transfers",
    },
    {
      key: "ready_to_press",
      href: "/dtf/ready-transfers?type=ready_to_press",
      label: isTr ? "Tekli Baskıya Hazır" : "Single Ready-to-Press",
    },
    {
      key: "dtf_bundle",
      href: "/dtf/ready-transfers?type=dtf_bundle",
      label: isTr ? "Çoklu Transfer Paketleri" : "Multi-Print Bundles",
    },
  ] as const

  return (
    <main
      data-testid="dtf-ready-transfers-page"
      className="min-h-screen bg-[#FAF9F6] text-[#222325] py-12"
    >
      <div className="content-container">
        <div className="rounded-2xl bg-[#222325] text-[#FAF9F6] p-8 sm:p-10 border border-[#B29460]/35">
          <p className="text-xs tracking-[0.22em] text-[#B29460] font-bold uppercase">
            NİZAMLAR / {isTr ? "HAZIR KATALOG" : "READY CATALOG"}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold mt-3">
            {t("dtfReady")}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-white/80 max-w-2xl leading-relaxed">
            {t("dtfReadyBody")}
          </p>
          <p className="mt-4 inline-block rounded-md border border-[#B29460]/50 bg-[#49372E]/60 px-3.5 py-1.5 text-xs font-semibold text-[#F3EFE7]">
            {t("transferOnly")}
          </p>
        </div>

        {/* Category / Product Type Filter Tabs */}
        <div
          className="flex flex-wrap items-center gap-2.5 mt-8"
          role="navigation"
          aria-label={isTr ? "Transfer tipi filtresi" : "Transfer type filter"}
        >
          {filterTabs.map((tab) => {
            const isActive = activeFilter === tab.key
            return (
              <Link
                key={tab.key}
                href={tab.href}
                className={`rounded-full px-4 py-2 text-xs font-bold transition-colors border ${
                  isActive
                    ? "bg-[#222325] text-[#FAF9F6] border-[#222325]"
                    : "bg-white text-[#222325] border-[#B29460]/40 hover:border-[#222325]"
                }`}
              >
                {tab.label}
              </Link>
            )
          })}
        </div>

        {/* Filtered Transfer Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          {filteredSpecs.map((spec) => {
            const product = result.response.products.find(
              (p) => p.handle === spec.handle
            )
            const bundles = Array.isArray(spec.presets_json?.bundles)
              ? (spec.presets_json.bundles as {
                  code: string
                  label: string
                  width_in: number
                  height_in: number
                }[])
              : []

            return (
              <article
                key={spec.id}
                className="rounded-xl border border-[#B29460]/35 bg-white p-6 flex flex-col justify-between shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#B29460] mb-3">
                    <span>
                      {spec.product_type === "dtf_bundle"
                        ? isTr
                          ? "PAKET SET"
                          : "BUNDLE PACK"
                        : isTr
                          ? "BASKIYA HAZIR"
                          : "READY TO PRESS"}
                    </span>
                    <span>300 DPI</span>
                  </div>

                  {product?.thumbnail ? (
                    <img
                      src={product.thumbnail}
                      alt={product.title || ""}
                      className="aspect-square object-contain w-full mb-4 rounded-lg bg-[#FAF9F6]"
                    />
                  ) : (
                    <div className="mb-4 rounded-lg bg-[#FAF9F6] p-3 border border-[#B29460]/20">
                      <TransferFilm compact />
                    </div>
                  )}

                  <h2 className="text-xl font-bold text-[#222325]">
                    {isTr ? spec.title_tr || spec.title_en : spec.title_en}
                  </h2>
                  <p className="text-sm mt-2.5 text-[#49372E] leading-relaxed">
                    {isTr
                      ? spec.description_tr || spec.description_en
                      : spec.description_en}
                  </p>

                  {bundles.length > 0 && (
                    <ul className="mt-4 space-y-1.5 border-t border-[#B29460]/20 pt-3 text-xs text-[#222325]/80">
                      {bundles.map((b) => (
                        <li
                          key={b.code}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="truncate font-medium">{b.label}</span>
                          <span className="font-mono text-[11px] text-[#49372E] shrink-0">
                            {b.width_in}&quot; × {b.height_in}&quot;
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-[#B29460]/20 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={
                      product?.handle
                        ? `/products/${product.handle}`
                        : "/dtf/upload?mode=custom"
                    }
                    className="inline-flex items-center gap-2 rounded-md bg-[#222325] text-[#FAF9F6] px-4 py-2.5 text-xs font-bold hover:bg-[#49372E] transition-colors"
                  >
                    <span>{t("dtfOrder")}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Link
                    href="/how-to-apply"
                    className="text-xs font-semibold text-[#49372E] hover:text-[#222325] underline underline-offset-4"
                  >
                    {t("howToApply")}
                  </Link>
                </div>
              </article>
            )
          })}
        </div>

        {/* Custom Artwork Alternative Banner */}
        <div className="mt-12 rounded-xl border border-[#B29460]/35 bg-[#eeeae2] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#222325]">
              {isTr
                ? "Kendi tasarım dosyanızla sipariş vermek ister misiniz?"
                : "Want to print your own custom artwork?"}
            </h2>
            <p className="text-sm text-[#49372E] mt-1">
              {isTr
                ? "Gang Sheet oluşturucu ile çoklu dizilim yapın veya hazır baskı dosyanızı doğrudan yükleyin."
                : "Arrange multiple designs on a single roll with the Gang Sheet Builder or upload your ready print sheet."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/gang-sheet-builder"
              className="rounded-md bg-[#222325] text-[#FAF9F6] px-5 py-2.5 text-xs font-bold"
            >
              {t("gangSheetBuilder")} →
            </Link>
            <Link
              href="/dtf/upload"
              className="rounded-md border border-[#49372E] px-5 py-2.5 text-xs font-bold text-[#222325]"
            >
              {t("dtfUpload")}
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
