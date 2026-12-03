"use client"

import Link from "next/link"
import { useParams, usePathname } from "next/navigation"
import React from "react"

const KNOWN_COUNTRY_PREFIX_RE =
  /^\/(tr|us|dk|fr|de|it|es|se|gb)(?=\/|$|\?|#)/i

export function buildLocalizedHref(rawHref: string, countryCode?: string): {
  href: string
  isExternal: boolean
} {
  const trimmed = (rawHref || "").trim()
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return { href: trimmed, isExternal: true }
  }

  const code = (countryCode || "tr").toLowerCase()
  const stripped = trimmed.replace(KNOWN_COUNTRY_PREFIX_RE, "")

  if (!stripped || stripped === "/") {
    return { href: `/${code}`, isExternal: false }
  }

  if (stripped.startsWith("#") || stripped.startsWith("?")) {
    return { href: `/${code}${stripped}`, isExternal: false }
  }

  const normalizedPath = stripped.startsWith("/") ? stripped : `/${stripped}`
  return { href: `/${code}${normalizedPath}`, isExternal: false }
}

export function scrollToAnchorElement(hashId: string) {
  if (typeof window === "undefined" || !hashId) return false
  const cleanId = decodeURIComponent(hashId.replace(/^#/, ""))
  const target = document.getElementById(cleanId)
  if (!target) return false
  target.scrollIntoView({ behavior: "smooth", block: "start" })
  return true
}

/**
 * Next.js `<Link />` wrapper that dynamically prefixes the active country code,
 * prevents double country prefixes, handles external links safely, and preserves
 * client navigation even when closing drawers/menus on click.
 */
const LocalizedClientLink = ({
  children,
  href,
  onClick,
  ...props
}: {
  children?: React.ReactNode
  href: string
  className?: string
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void
  passHref?: true
  [x: string]: unknown
}) => {
  const params = useParams()
  const pathname = usePathname()
  const countryCode =
    typeof params?.countryCode === "string" ? params.countryCode : "tr"

  const { href: resolvedHref, isExternal } = buildLocalizedHref(
    href,
    countryCode
  )

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) {
      // Defer drawer/menu close callbacks by a microtask/tick so unmounting
      // never interrupts Next.js Link's synchronous click navigation handler.
      window.setTimeout(() => {
        onClick(event)
      }, 0)
    }

    if (!isExternal && resolvedHref.includes("#")) {
      const [targetPathPart, hashPart] = resolvedHref.split("#")
      const targetPathname = targetPathPart.split("?")[0]
      if (hashPart && pathname === targetPathname) {
        window.requestAnimationFrame(() => {
          scrollToAnchorElement(hashPart)
        })
      }
    }
  }

  if (isExternal) {
    return (
      <a
        href={resolvedHref}
        target="_blank"
        rel="noreferrer"
        onClick={onClick}
        {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {children}
      </a>
    )
  }

  return (
    <Link href={resolvedHref} onClick={handleClick} {...props}>
      {children}
    </Link>
  )
}

export default LocalizedClientLink
