import { getTranslation } from "@lib/i18n/server"
import { Metadata } from "next"
import { fetchDtfCatalog } from "@lib/data/dtf"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export const dynamic = "force-dynamic"

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const { t } = await getTranslation(countryCode)
  return {
    title: `${t("howToApply")} | Nizamlar Baskı`,
    description: t("content003"),
  }
}

export default async function HowToApplyDtfPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { locale, t } = await getTranslation(countryCode)
  const catalog = await fetchDtfCatalog(countryCode)
  const specs = catalog?.products || []
  const approvedSpecs = specs.filter((s) => s.application_approved)
  const anyHomeIronVerified = specs.some(
    (s) => s.application_approved && s.home_iron_verified
  )

  return (
    <section
      data-testid="how-to-apply-page"
      className="min-h-screen bg-brand-cream-light text-brand-anthracite py-12 px-4 sm:px-8"
    >
      <div className="mx-auto max-w-5xl flex flex-col gap-8">
        {/* Editorial Hero Header */}
        <div className="rounded-2xl bg-brand-anthracite text-brand-cream-light p-8 sm:p-10 border border-brand-gold/50 shadow-sm">
          <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-gold block mb-2">
            {t("content001")}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
            {t("content002")}
          </h1>
          <p className="text-sm sm:text-base text-brand-cream-light/90 max-w-2xl leading-relaxed mb-4">
            {t("content003")}
          </p>
          <span
            data-testid="apply-garment-disclaimer"
            className="inline-block rounded-md border border-brand-gold bg-brand-brown px-3.5 py-1.5 text-xs font-bold text-brand-cream-light"
          >
            {t("contentDisclaimer")}
          </span>
        </div>

        {/* General Preparation Workflow */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              step: "01",
              title: t("content010"),
              body: t("content011"),
            },
            {
              step: "02",
              title: t("content012"),
              body: t("content013"),
            },
            {
              step: "03",
              title: t("content014"),
              body: t("content015"),
            },
            {
              step: "04",
              title: t("content016"),
              body: t("content017"),
            },
          ].map((card) => (
            <div
              key={card.step}
              className="rounded-2xl border border-brand-stone bg-brand-white p-6 flex flex-col gap-2"
            >
              <span className="font-mono text-xs font-extrabold text-brand-gold">
                {t("applyStep")} {card.step}
              </span>
              <h2 className="text-lg font-extrabold text-brand-anthracite">
                {card.title}
              </h2>
              <p className="text-sm text-brand-brown-dark leading-relaxed">
                {card.body}
              </p>
            </div>
          ))}
        </div>

        {/* Strict Operator-Verified Parameter Gate */}
        <div
          data-testid="verified-application-parameters-card"
          className="rounded-2xl border border-brand-gold bg-brand-white p-6 sm:p-8 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-brand-anthracite">
              {t("content004")}
            </h2>
            <span className="rounded-full bg-brand-anthracite px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-gold">
              {approvedSpecs.length > 0 ? t("content018") : t("content019")}
            </span>
          </div>

          {approvedSpecs.length > 0 ? (
            <div className="flex flex-col gap-3">
              {approvedSpecs.map((spec) => (
                <div
                  key={spec.id}
                  className="rounded-xl border border-brand-stone bg-brand-cream-light p-4 text-sm"
                >
                  <strong className="block text-brand-anthracite mb-1">
                    {locale === "tr" ? spec.title_tr || spec.title_en : spec.title_en}
                  </strong>
                  <pre className="text-xs font-mono text-brand-brown-dark whitespace-pre-wrap">
                    {JSON.stringify(
                      spec.application_instructions_json,
                      null,
                      2
                    )}
                  </pre>
                </div>
              ))}
            </div>
          ) : (
            <div
              data-testid="unapproved-parameters-guardrail"
              className="rounded-xl border border-brand-stone bg-brand-cream-light p-4 text-sm text-brand-brown-dark leading-relaxed"
            >
              <strong className="text-brand-anthracite block mb-1">
                {t("content005")}
              </strong>
              {t("content006")}
            </div>
          )}

          {!anyHomeIronVerified && (
            <p
              data-testid="home-iron-verification-notice"
              className="text-xs font-semibold text-brand-brown"
            >
              {t("content007")}
            </p>
          )}

          <div className="pt-2 flex flex-wrap gap-3">
            <LocalizedClientLink
              href="/dtf/ready-transfers"
              className="rounded-lg bg-brand-anthracite px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-brand-cream-light border border-brand-gold"
            >
              {t("content008")}
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/gang-sheet-builder"
              className="rounded-lg border border-brand-anthracite bg-brand-white px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-brand-anthracite"
            >
              {t("content009")}
            </LocalizedClientLink>
          </div>
        </div>
      </div>
    </section>
  )
}
