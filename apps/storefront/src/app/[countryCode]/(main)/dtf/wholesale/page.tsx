import DealerForm from "@modules/dtf-first/dealer-form"
import { getTranslation } from "@lib/i18n/server"
import Link from "@modules/common/components/localized-client-link"
export default async function WholesalePage({ params }: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await params
  const { t } = await getTranslation(countryCode)
  return <main className="content-container py-12 max-w-4xl"><p className="text-[#B29460] font-bold text-xs tracking-widest">NIZAMLAR / B2B</p><h1 className="text-4xl font-bold mt-4">{t("dtfWholesale")}</h1><p className="mt-6 leading-relaxed text-[#49372E]">{t("dtfWholesaleBody")}</p><div className="flex flex-wrap gap-4 mt-8"><Link href="/contact" className="bg-[#222325] text-[#FAF9F6] rounded px-6 py-3 font-bold">{t("dtfQuote")}</Link><Link href="/account" className="border border-[#B29460] rounded px-6 py-3 font-bold">{t("myAccount")}</Link></div><DealerForm /></main>
}
