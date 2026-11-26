"use server"

import { cookies } from "next/headers"

/** UI language never changes a cart, country, currency or commerce provider. */
export async function setUiLocale(locale: "en" | "tr") {
  if (locale !== "en" && locale !== "tr")
    throw new Error("Unsupported language")
  const cookieStore = await cookies()
  cookieStore.set("_medusa_locale", locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
}
