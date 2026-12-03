"use client"

import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  type ReactNode,
} from "react"
import {
  localizedContent,
  translateText,
  translate,
  type Locale,
  type TranslationKey,
} from "./dictionaries"

const LanguageContext = createContext<Locale>("en")
export function LanguageProvider({
  locale,
  children,
  syncDocument = true,
}: {
  locale: Locale
  children: ReactNode
  syncDocument?: boolean
}) {
  useEffect(() => {
    if (syncDocument) document.documentElement.lang = locale
  }, [locale, syncDocument])
  return (
    <LanguageContext.Provider value={locale}>
      {children}
    </LanguageContext.Provider>
  )
}
export function useTranslation() {
  const locale = useContext(LanguageContext)
  const t = useCallback(
    (key: TranslationKey) => translate(locale, key),
    [locale]
  )
  return { locale, t }
}

export function TranslatedText({ text }: { text: string }) {
  const { locale } = useTranslation()
  return <>{translateText(locale, text)}</>
}

export function LocalizedContent({
  value,
  metadata,
  field,
}: {
  value?: string | null
  metadata?: Record<string, unknown> | null
  field: string
}) {
  const { locale } = useTranslation()
  return <>{localizedContent(value, metadata, field, locale)}</>
}
