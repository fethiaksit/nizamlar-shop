import "server-only"
import { cookies } from "next/headers"
import { normalizeLocale, translate, type TranslationKey } from "./dictionaries"

export async function getTranslation(countryCode?: string) {
  const cookieStore = await cookies()
  const locale =
    normalizeLocale(cookieStore.get("_medusa_locale")?.value) ||
    (countryCode?.toLowerCase() === "tr" ? "tr" : "en")
  return { locale, t: (key: TranslationKey) => translate(locale, key) }
}
