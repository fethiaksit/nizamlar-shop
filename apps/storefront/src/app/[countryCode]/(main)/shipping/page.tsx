import { getTranslation } from "@lib/i18n/server"
import { Metadata } from "next"

import { getStorePolicies } from "@lib/data/store-policies"
import {
  PoliciesUnavailable,
  PolicyPage,
  ShippingSummary,
} from "@modules/policies/templates"

export const dynamic = "force-dynamic"
export const revalidate = 60

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const { t } = await getTranslation(countryCode)
  return {
    title: `${t("shipping")} | Nizamlar Baskı`,
    description: t("shippingRates"),
  }
}

export default async function ShippingPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { locale, t } = await getTranslation(countryCode)
  const isUs = countryCode.toLowerCase() === "us"
  const { current, currencyCode } = await getStorePolicies(countryCode)

  return (
    <PolicyPage title={isUs ? t("shippingTitleUs") : t("shippingTitle")}>
      {isUs && (
        <div
          data-testid="us-shipping-policy-disclosure"
          className="mb-6 rounded-xl border border-brand-gold/60 bg-brand-cream-light p-5 text-sm text-brand-anthracite space-y-2"
        >
          <p className="font-bold">{t("contentDisclaimer")}</p>
          <p>{t("shippingUsIntro")}</p>
          <p>{t("shippingCustoms")}</p>
        </div>
      )}
      {current ? (
        <>
          <p>
            {countryCode.toUpperCase()} · {t("shippingRates")}
          </p>
          <ShippingSummary
            policies={current}
            currencyCode={currencyCode}
            locale={locale}
          />
          <p className="text-ui-fg-subtle">{t("shippingFinal")}</p>
        </>
      ) : (
        <PoliciesUnavailable locale={locale} />
      )}
    </PolicyPage>
  )
}
