import DealerApplications from "./dealer-applications"
import { Container, Heading, Text, Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { adminFetch } from "../../lib/client"

type RecordData = Record<string, unknown>
function priceForm(row: RecordData): RecordData {
  const lengths = row.gang_sheet_lengths_json as { tiers?: unknown[]; meter_tiers?: unknown[] } | unknown[] | undefined
  return {
    code: row.code,
    audience: (row.gang_sheet_lengths_json as { audience?: string })?.audience || "retail",
    country_code: row.currency_code === "TRY" ? "tr" : "us",
    ...Object.fromEntries(["rate_per_sq_inch_cents", "min_transfer_unit_cents", "min_order_cents", "gang_sheet_width_in", "max_print_width_in", "max_print_height_in", "min_dimension_in", "min_margin_in", "min_gap_in", "target_dpi", "min_acceptable_dpi", "printer_rip_verified"].map((key) => [key, row[key]])),
    gang_sheet_lengths: Array.isArray(lengths) ? lengths : lengths?.tiers || [],
    meter_tiers: Array.isArray(lengths) ? [] : lengths?.meter_tiers || [],
    quantity_tiers: row.quantity_tiers_json || [],
  }
}

const DtfConfigAdminPage = () => {
  const [rules, setRules] = useState<RecordData[]>([])
  const [products, setProducts] = useState<RecordData[]>([])
  const [pricing, setPricing] = useState("")
  const [product, setProduct] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  async function load() {
    const [r, p] = await Promise.all([adminFetch<{ pricingRules: RecordData[] }>("/admin/dtf/pricing-rules"), adminFetch<{ products: RecordData[] }>("/admin/dtf/products")])
    if (r.error || p.error) { setMessage(r.error || p.error || "Load failed"); return }
    setRules(r.data?.pricingRules || []); setProducts(p.data?.products || [])
  }
  useEffect(() => { void load() }, [])
  async function save(endpoint: string, value: string) {
    setBusy(true); setMessage("")
    try {
      const body = JSON.parse(value)
      const result = await adminFetch(endpoint, { method: "POST", body: JSON.stringify(body) })
      if (result.error) throw new Error(result.error)
      setMessage("Saved. Regional prices are independent; existing rules and tiers are retained.")
      await load()
    } catch (e) { setMessage(e instanceof Error ? e.message : "Invalid JSON") }
    finally { setBusy(false) }
  }
  return <div className="flex flex-col gap-6 max-w-5xl">
    <Container><Heading level="h1">DTF / Regional pricing &amp; catalogue</Heading><Text className="mt-2">All amounts are integer minor units: USD cents or TRY kuruş. TR uses independently configured meter tiers; no currency conversion. Roll width remains in inches internally and requires physical RIP verification.</Text><div className="flex gap-4 mt-4 text-sm underline"><a href="/app/dtf-production">Production queue</a><a href="/app/site-hero">Homepage banners</a><a href="/app/site-navigation">Navigation</a><a href="/app/products">Product photos &amp; categories</a></div></Container>
    <Container><Heading level="h2">Regional tariffs &amp; production limits</Heading><Text className="my-3">Select a rule to edit its current values. The JSON editor retains every configured tier. A TRY tariff requires meter_tiers with min_meters and price_per_meter_cents. Changing a retail rule only deactivates rules in the same currency.</Text>
      <select aria-label="Pricing rule" className="border rounded p-2 w-full" onChange={(e) => { const row = rules.find((r) => r.code === e.target.value); if (row) setPricing(JSON.stringify(priceForm(row), null, 2)) }}><option value="">Select tariff</option>{rules.map((r) => <option key={String(r.code)} value={String(r.code)}>{String(r.currency_code)} / {String(r.code)} {r.is_active ? "(active)" : ""}</option>)}</select>
      <Text className="my-3">To add a Turkish tariff, select an existing rule as a structural template, change code and country_code to tr, enter approved TRY amounts and meter tiers, and verify every physical limit before saving.</Text>
      <textarea aria-label="Tariff configuration" value={pricing} onChange={(e) => setPricing(e.target.value)} rows={22} className="font-mono text-xs w-full border rounded p-3" spellCheck={false} />
      <Button disabled={busy || !pricing} onClick={() => void save("/admin/dtf/pricing-rules", pricing)} className="mt-3">Save tariff</Button>
    </Container>
    <Container><Heading level="h2">DTF products</Heading><Text className="my-3">Select an existing product, or enter a new product spec. Use medusa_product_id and the matching handle to connect actual product images, categories and variants from Products. Never publish designs without usage rights.</Text>
      <select aria-label="DTF product" className="border rounded p-2 w-full mb-3" onChange={(e) => { const row = products.find((p) => p.handle === e.target.value); if (row) { const { id, created_at, updated_at, deleted_at, ...payload } = row; void id; void created_at; void updated_at; void deleted_at; setProduct(JSON.stringify(payload, null, 2)) } }}><option value="">Select product</option>{products.map((p) => <option key={String(p.handle)} value={String(p.handle)}>{String(p.title_tr || p.title_en)}</option>)}</select>
      <textarea aria-label="Product configuration" value={product} onChange={(e) => setProduct(e.target.value)} rows={18} className="font-mono text-xs w-full border rounded p-3" spellCheck={false} /><Button disabled={busy || !product} onClick={() => void save("/admin/dtf/products", product)} className="mt-3">Save DTF product</Button>
    </Container>
    <DealerApplications />
    {message && <Text role="status">{message}</Text>}
  </div>
}

export default DtfConfigAdminPage
