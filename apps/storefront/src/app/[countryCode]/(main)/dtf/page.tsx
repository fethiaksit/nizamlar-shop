import { fetchDtfCatalog } from "@lib/data/dtf"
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
    title: `${t("dtfPrint")} | Nizamlar Baskı`,
    description: t("dtfDescription"),
  }
}

export default async function DtfHubPage({
  params,
}: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await params
  const { t, locale } = await getTranslation(countryCode)
  const isTr = locale === "tr"
  const catalog = await fetchDtfCatalog(countryCode)
  const pricing = catalog?.pricingRule

  const services = [
    {
      mark: "01",
      title: t("gangSheetBuilder"),
      body: t("dtfGangBody"),
      href: "/gang-sheet-builder",
    },
    {
      mark: "02",
      title: t("dtfUpload"),
      body: t("dtfMeterBody"),
      href: "/dtf/upload",
    },
    {
      mark: "03",
      title: t("dtfCustom"),
      body: isTr
        ? "Tasarımınızı istediğiniz genişlik ve yükseklik ölçülerinde tekil DTF transfer olarak sipariş edin."
        : "Order individual custom-sized DTF transfers tailored to your exact width and height.",
      href: "/dtf/upload?mode=custom",
    },
    {
      mark: "04",
      title: t("dtfReady"),
      body: t("dtfReadyBody"),
      href: "/dtf/ready-transfers",
    },
    {
      mark: "05",
      title: t("dtfWholesale"),
      body: t("dtfWholesaleBody"),
      href: "/dtf/wholesale",
    },
  ]

  return (
    <main
      data-testid="dtf-hub-page"
      className="min-h-screen bg-[#FAF9F6] text-[#222325] py-12"
    >
      <div className="content-container">
        <div className="rounded-2xl bg-[#222325] text-[#FAF9F6] p-8 sm:p-12 border border-[#B29460]/35 grid lg:grid-cols-[1.3fr_0.7fr] gap-8 items-center">
          <div>
            <p className="text-xs tracking-[0.22em] text-[#B29460] font-bold uppercase">
              NİZAMLAR / DTF STUDIO
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold mt-3 tracking-tight">
              {t("dtfPrint")}
            </h1>
            <p className="mt-4 text-sm sm:text-base text-white/80 max-w-xl leading-relaxed">
              {t("dtfDescription")}
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link
                href="/gang-sheet-builder"
                className="rounded-md bg-[#B29460] text-[#222325] px-5 py-3 text-xs font-bold"
              >
                {t("gangSheetBuilder")} →
              </Link>
              <Link
                href="/dtf/ready-transfers"
                className="rounded-md border border-white/30 px-5 py-3 text-xs font-semibold text-[#FAF9F6]"
              >
                {t("dtfReady")}
              </Link>
            </div>
            <p className="mt-5 text-xs text-white/65">{t("transferOnly")}</p>
          </div>
          <div className="min-w-0">
            <TransferFilm />
          </div>
        </div>

        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
          {services.map((service) => (
            <article
              key={service.mark}
              className="rounded-xl border border-[#B29460]/35 bg-white p-6 flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[#B29460]">
                  <span>{service.mark} / DTF</span>
                  <span aria-hidden="true">↗</span>
                </div>
                <h2 className="text-xl font-bold mt-3">{service.title}</h2>
                <p className="text-sm text-[#49372E] mt-2.5 leading-relaxed">
                  {service.body}
                </p>
              </div>
              <Link
                href={service.href}
                className="inline-block font-bold text-sm mt-6 underline underline-offset-4 hover:text-[#49372E]"
              >
                {t("dtfOrder")} →
              </Link>
            </article>
          ))}
        </section>

        <section className="mt-12 rounded-xl border border-[#B29460]/30 bg-white p-6 sm:p-8 grid md:grid-cols-2 gap-8 items-start">
          <div>
            <h2 className="text-2xl font-bold">{t("dtfPriceTitle")}</h2>
            {pricing ? (
              <table className="w-full text-sm mt-4">
                <caption className="text-left text-[#49372E] mb-3">
                  {countryCode.toLowerCase() === "tr"
                    ? `${(pricing.gang_sheet_width_in * 2.54).toFixed(2)} cm`
                    : `${pricing.gang_sheet_width_in} in`}{" "}
                  / {pricing.currency_code}
                </caption>
                <tbody>
                  {pricing.currency_code === "TRY"
                    ? (pricing.meter_tiers || []).map((tier) => (
                        <tr
                          key={tier.min_meters}
                          className="border-b border-[#B29460]/20"
                        >
                          <th scope="row" className="py-2.5 text-left font-medium">
                            {tier.min_meters}+ m
                          </th>
                          <td className="text-right">
                            {new Intl.NumberFormat("tr-TR", {
                              style: "currency",
                              currency: "TRY",
                            }).format(tier.price_per_meter_cents / 100)}{" "}
                            / m
                          </td>
                        </tr>
                      ))
                    : pricing.gang_sheet_lengths.map((tier) => (
                        <tr
                          key={tier.length_in}
                          className="border-b border-[#B29460]/20"
                        >
                          <th scope="row" className="py-2.5 text-left font-medium">
                            {tier.length_in} in
                          </th>
                          <td className="text-right">
                            {new Intl.NumberFormat("en-US", {
                              style: "currency",
                              currency: pricing.currency_code,
                            }).format(tier.price_cents / 100)}
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-3 text-sm text-[#49372E]">{t("dtfPricePending")}</p>
            )}
          </div>

          <div>
            <h2 className="text-2xl font-bold">{t("dtfQuality")}</h2>
            <p className="text-sm text-[#49372E] mt-3 leading-relaxed">
              {t("dtfQualityBody")}
            </p>
            <div className="flex flex-wrap gap-4 mt-5">
              <Link href="/how-to-apply" className="text-sm font-bold underline">
                {t("howToApply")} →
              </Link>
              <Link href="/order-tracking" className="text-sm font-bold underline">
                {t("trackOrder")} →
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
