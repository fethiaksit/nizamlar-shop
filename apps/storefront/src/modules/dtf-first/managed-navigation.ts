import { dtfNavigation, type DtfNavigationItem } from "./navigation"
export type ManagedDtfNavigationItem = Omit<DtfNavigationItem, "children"> & { title?: string; children?: ManagedDtfNavigationItem[] }
/** Existing site-management titles override by route; required ordering paths remain available. */
export function managedDtfNavigation(value: unknown): ManagedDtfNavigationItem[] {
  const labels = new Map<string, string>()
  function visit(items: unknown) {
    if (!Array.isArray(items)) return
    for (const entry of items.slice(0, 100)) {
      if (!entry || typeof entry !== "object") continue
      const row = entry as Record<string, unknown>
      if (typeof row.href === "string" && typeof row.title === "string" && row.title.trim()) labels.set(row.href, row.title.trim().slice(0, 120))
      if (Array.isArray(row.children)) visit(row.children)
    }
  }
  visit(value)
  function apply(items: DtfNavigationItem[]): ManagedDtfNavigationItem[] {
    return items.map((item) => ({ ...item, title: labels.get(item.href), children: item.children ? apply(item.children) : undefined }))
  }
  return apply(dtfNavigation)
}
