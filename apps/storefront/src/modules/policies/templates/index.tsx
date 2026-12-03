import type { Locale } from "@lib/i18n/dictionaries"
import { convertToLocale } from "@lib/util/money"
import { formatDayRange, StorePolicies } from "@lib/util/store-policies"

export const formatShippingRate = (
  rate: number,
  currencyCode: string,
  locale: Locale = "en"
) =>
  rate === 0
    ? locale === "tr"
      ? "Ücretsiz"
      : "Free"
    : convertToLocale({ amount: rate, currency_code: currencyCode })

export const PolicyPage = ({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) => (
  <div className="content-container py-12 max-w-4xl" data-testid="policy-page">
    <h1 className="text-2xl-semi mb-8 text-brand-anthracite">{title}</h1>
    <div className="flex flex-col gap-6 text-base-regular text-ui-fg-base">
      {children}
    </div>
  </div>
)

export const PoliciesUnavailable = ({ locale = "en" }: { locale?: Locale }) => (
  <p className="text-ui-fg-subtle">
    {locale === "tr"
      ? "Bu bölge için kargo ve teslimat detayları güncellenmektedir. Sipariş ve kargo bilgisi için destek ekibimizle iletişime geçebilirsiniz."
      : "Policy details for this region haven't been published yet."}
  </p>
)

export const ShippingSummary = ({
  policies,
  currencyCode,
  locale = "en",
}: {
  policies: StorePolicies
  currencyCode: string
  locale?: Locale
}) => (
  <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-xl border border-brand-stone bg-brand-white p-6">
    <dt className="text-ui-fg-subtle font-semibold">
      {locale === "tr" ? "Kargo ücreti" : "Shipping rate"}
    </dt>
    <dd>{formatShippingRate(policies.shippingRate, currencyCode, locale)}</dd>
    <dt className="text-ui-fg-subtle font-semibold">
      {locale === "tr" ? "Üretim ve hazırlık süresi" : "Processing time"}
    </dt>
    <dd>
      {formatDayRange(policies.handlingDays)}{" "}
      {locale === "tr" ? "iş günü" : "business days"}
    </dd>
    <dt className="text-ui-fg-subtle font-semibold">
      {locale === "tr" ? "Tahmini teslimat süresi" : "Delivery time"}
    </dt>
    <dd>
      {formatDayRange(policies.transitDays)}{" "}
      {locale === "tr"
        ? "iş günü (kargoya verildikten sonra)"
        : "business days after dispatch"}
    </dd>
  </dl>
)
