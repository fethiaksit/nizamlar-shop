"use client"

import { useEffect, useRef } from "react"

const EVENT = "nizamlar:navbar-panel"

export function announceNavbarPanel(id: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: id }))
}

export default function useNavbarPanel(id: string, close: () => void) {
  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    const dismiss = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) closeRef.current()
    }
    window.addEventListener(EVENT, dismiss)
    return () => window.removeEventListener(EVENT, dismiss)
  }, [id])
}

export function NavbarPanelDismiss({
  id,
  close,
}: {
  id: string
  close: () => void
}) {
  useNavbarPanel(id, close)
  return null
}
