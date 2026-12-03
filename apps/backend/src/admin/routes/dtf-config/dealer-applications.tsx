import { Button, Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { adminFetch } from "../../lib/client"
type Application = { id: string; customer_id: string; company_name: string; monthly_meters: number; note: string; status: string; pricing_rule_code?: string | null }
export default function DealerApplications() {
  const [applications, setApplications] = useState<Application[]>([])
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  async function load() { const r = await adminFetch<{ applications: Application[] }>("/admin/dtf/dealer-applications"); if (r.error) setMessage(r.error); else setApplications(r.data?.applications || []) }
  useEffect(() => { void load() }, [])
  async function review(row: Application, status: "approved" | "rejected") {
    setBusy(true)
    const r = await adminFetch("/admin/dtf/dealer-applications", { method: "POST", body: JSON.stringify({ customer_id: row.customer_id, status, pricing_rule_code: row.pricing_rule_code || null }) })
    setMessage(r.error || "Application updated")
    if (!r.error) await load()
    setBusy(false)
  }
  return <Container><Heading level="h2">Dealer applications</Heading><Text className="my-3">Assign an active tariff with audience = dealer. Pending/rejected accounts and guests can never access private prices.</Text>{applications.map((row) => <div key={row.id} className="border-t py-4 space-y-3"><Text>{row.company_name} / {row.monthly_meters} m / {row.status}</Text><Text>{row.note}</Text><input aria-label={`Private tariff for ${row.company_name}`} placeholder="Dealer pricing rule code" value={row.pricing_rule_code || ""} className="border rounded p-2" onChange={(e) => setApplications((prev) => prev.map((r) => r.id === row.id ? { ...r, pricing_rule_code: e.target.value } : r))} /><div className="flex gap-3"><Button disabled={busy} onClick={() => void review(row, "approved")}>Approve</Button><Button disabled={busy} variant="secondary" onClick={() => void review(row, "rejected")}>Reject</Button></div></div>)}{message && <Text role="status">{message}</Text>}</Container>
}
