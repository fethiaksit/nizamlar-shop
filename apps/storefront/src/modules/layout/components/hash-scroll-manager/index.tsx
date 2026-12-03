"use client"

import { scrollToAnchorElement } from "@modules/common/components/localized-client-link"
import { usePathname, useSearchParams } from "next/navigation"
import { useEffect } from "react"

export default function HashScrollManager() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchKey = searchParams?.toString() ?? ""

  useEffect(() => {
    const runScroll = () => {
      const hash = window.location.hash
      if (!hash || hash.length <= 1) return
      scrollToAnchorElement(hash)
      const retryTimer = window.setTimeout(() => {
        scrollToAnchorElement(hash)
      }, 220)
      return () => window.clearTimeout(retryTimer)
    }

    const cleanupInitial = runScroll()
    const handleHashChange = () => {
      runScroll()
    }
    window.addEventListener("hashchange", handleHashChange)
    return () => {
      cleanupInitial?.()
      window.removeEventListener("hashchange", handleHashChange)
    }
  }, [pathname, searchKey])

  return null
}
