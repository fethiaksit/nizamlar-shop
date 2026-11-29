import { getTranslation } from "@lib/i18n/server"
import { Metadata } from "next"
import { toJsonLd } from "@lib/util/product-structured-data"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "US DTF Transfers FAQ | Nizamlar DTF USA",
  description:
    "Frequently asked questions about ordering Ready-to-Press DTF transfers, Custom DTF Studio files, 22-inch Gang Sheets, and express shipping from Türkiye to the USA.",
}

export default async function UsDtfFaqPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { t } = await getTranslation(countryCode)
  const FAQ_ITEMS = [
    { q: t("faqQ0"), a: t("faqA0") },
    { q: t("faqQ1"), a: t("faqA1") },
    { q: t("faqQ2"), a: t("faqA2") },
    { q: t("faqQ3"), a: t("faqA3") },
    { q: t("faqQ4"), a: t("faqA4") },
    { q: t("faqQ5"), a: t("faqA5") },
  ]
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  }

  return (
    <section
      data-testid="dtf-faq-page"
      className="min-h-screen bg-brand-cream-light text-brand-anthracite py-12 px-4 sm:px-8"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(faqSchema) }}
      />
      <div className="mx-auto max-w-4xl flex flex-col gap-6">
        <div className="rounded-2xl bg-brand-anthracite text-brand-cream-light p-8 border border-brand-gold/50">
          <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-gold block mb-2">
            {t("content020")}
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight mb-2">
            {t("content021")}
          </h1>
          <p className="text-sm text-brand-cream-light/85">
            {t("contentDisclaimer")} {t("faqIntro")}
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {FAQ_ITEMS.map((item) => (
            <article
              key={item.q}
              className="rounded-2xl border border-brand-stone bg-brand-white p-6 shadow-xs"
            >
              <h2 className="text-base sm:text-lg font-extrabold text-brand-anthracite mb-2">
                {item.q}
              </h2>
              <p className="text-sm text-brand-brown-dark leading-relaxed">
                {item.a}
              </p>
            </article>
          ))}
        </div>

        <div className="rounded-2xl border border-brand-gold bg-brand-white p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <strong className="block text-sm font-extrabold text-brand-anthracite">
              {t("content022")}
            </strong>
            <span className="text-xs text-brand-brown-dark">
              {t("content023")}
            </span>
          </div>
          <LocalizedClientLink
            href="/order-tracking"
            className="rounded-lg bg-brand-anthracite px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-brand-cream-light border border-brand-gold"
          >
            {t("content024")}
          </LocalizedClientLink>
        </div>
      </div>
    </section>
  )
}
