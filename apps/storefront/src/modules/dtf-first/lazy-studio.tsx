"use client"
import dynamic from "next/dynamic"
import { useTranslation } from "@lib/i18n/client"
const Studio = dynamic(() => import("@modules/gang-sheet-builder"), { ssr: false, loading: () => <StudioLoading /> })
function StudioLoading() { const { t } = useTranslation(); return <p className="content-container py-12" role="status">{t("loading")}</p> }
export default function LazyStudio(props: { countryCode: string; carrierVariantId?: string }) { return <Studio {...props} /> }
