"use client"

import { ChevronDownMini } from "@medusajs/icons"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { clx } from "@modules/common/components/ui"
import type { FooterColumnModel } from "@modules/dtf-first/managed-navigation"
import { useState } from "react"

export default function FooterColumnsClient({
  columns,
}: {
  columns: FooterColumnModel[]
}) {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    columns.forEach((col, index) => {
      initial[col.id] = index === 0
    })
    return initial
  })

  const toggleColumn = (id: string) => {
    setOpenIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  return (
    <>
      {columns.map((column) => {
        const isOpen = Boolean(openIds[column.id])

        return (
          <div
            key={column.id}
            data-testid={`footer-column-${column.id}`}
            className="brand-footer-col"
          >
            {/* Desktop Heading */}
            <h3 className="hidden md:block">{column.title}</h3>

            {/* Mobile Accordion Trigger */}
            <button
              type="button"
              onClick={() => toggleColumn(column.id)}
              aria-expanded={isOpen}
              aria-controls={`footer-panel-${column.id}`}
              data-testid={`footer-accordion-${column.id}`}
              className="md:hidden flex items-center justify-between w-full py-3 border-b border-white/10 text-left"
            >
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#F8F6F0]">
                {column.title}
              </span>
              <ChevronDownMini
                className={clx(
                  "w-4 h-4 text-[#B29460] transition-transform duration-150 shrink-0",
                  isOpen ? "rotate-180" : ""
                )}
              />
            </button>

            <ul
              id={`footer-panel-${column.id}`}
              className={clx(
                "brand-footer-links list-none p-0 m-0",
                isOpen ? "block pt-2 pb-3 md:p-0" : "hidden md:block"
              )}
            >
              {column.links.map((link) => (
                <li key={link.id}>
                  <LocalizedClientLink
                    href={link.href}
                    className="brand-footer-link"
                  >
                    {link.title}
                  </LocalizedClientLink>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </>
  )
}
