import { Button, Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { adminFetch } from "../../lib/client"

type Design = {
  id: string
  title: string
  original_file_name: string
  preview_image_url: string
  pdf_page: number
  pdf_page_count: number
  garment_model: "tee" | "crewneck" | "sweater"
  garment_color: string
  print_side: "front" | "back"
  print_position_x: number
  print_position_y: number
  print_scale: number
  print_rotation: number
  sort_order: number
  is_published: boolean
}

const readBase64 = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result))
  reader.onerror = () => reject(reader.error)
  reader.readAsDataURL(file)
})

const fieldClass = "w-full rounded-md border border-ui-border-base bg-ui-bg-base px-3 py-2 text-sm"

const ThreeDGalleryPage = () => {
  const [designs, setDesigns] = useState<Design[]>([])
  const [selectedId, setSelectedId] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const selected = designs.find((item) => item.id === selectedId) || designs[0]

  async function load() {
    const result = await adminFetch<{ designs: Design[] }>("/admin/3d-gallery")
    if (result.error) return setMessage(result.error)
    setDesigns(result.data?.designs || [])
    setSelectedId((current) => current || result.data?.designs?.[0]?.id || "")
  }
  useEffect(() => { void load() }, [])

  async function upload(files: FileList | null) {
    if (!files?.length) return
    setBusy(true); setMessage("")
    try {
      for (const [index, file] of Array.from(files).entries()) {
        const response = await adminFetch("/admin/3d-gallery", { method: "POST", body: JSON.stringify({
          title: file.name.replace(/\.[^.]+$/, ""), fileName: file.name, mimeType: file.type,
          base64Data: await readBase64(file), pdfPage: 1, garmentModel: "tee", garmentColor: "#222325",
          printSide: "front", printPositionX: 0, printPositionY: 0, printScale: 1, printRotation: 0,
          sortOrder: designs.length + index, isPublished: false,
        }) })
        if (response.error) throw new Error(`${file.name}: ${response.error}`)
      }
      setMessage(`${files.length} tasarım yüklendi.`); await load()
    } catch (error) { setMessage(error instanceof Error ? error.message : "Yükleme başarısız") }
    finally { setBusy(false) }
  }

  async function patch(values: Record<string, unknown>) {
    if (!selected) return
    setBusy(true)
    const result = await adminFetch(`/admin/3d-gallery/${selected.id}`, { method: "PATCH", body: JSON.stringify(values) })
    setMessage(result.error || "Tasarım güncellendi."); setBusy(false); if (!result.error) await load()
  }
  async function remove() {
    if (!selected || !window.confirm("Bu tasarım ve dosyaları silinsin mi?")) return
    const result = await adminFetch(`/admin/3d-gallery/${selected.id}`, { method: "DELETE" })
    setMessage(result.error || "Tasarım silindi."); setSelectedId(""); await load()
  }
  async function move(delta: number) {
    if (!selected) return
    const index = designs.findIndex((item) => item.id === selected.id)
    const next = index + delta
    if (next < 0 || next >= designs.length) return
    const reordered = [...designs]; [reordered[index], reordered[next]] = [reordered[next], reordered[index]]
    setDesigns(reordered)
    await adminFetch("/admin/3d-gallery/reorder", { method: "POST", body: JSON.stringify({ ids: reordered.map((item) => item.id) }) })
    await load()
  }
  const previewTransform = useMemo(() => selected ? `translate(calc(-50% + ${selected.print_position_x * 45}px), calc(-50% + ${selected.print_position_y * 55}px)) rotate(${selected.print_rotation}deg) scale(${selected.print_scale})` : "", [selected])

  return <div className="flex max-w-7xl flex-col gap-6">
    <Container><Heading level="h1">3D Tasarım Koleksiyonu</Heading><Text className="mt-2">PDF, PNG, SVG veya WebP baskılarını yönetin. Yalnızca yayındaki tasarımlar ana sayfadaki dekoratif askılıkta görünür.</Text>
      <label className="mt-5 block rounded-lg border border-dashed border-ui-border-strong p-6 text-center"><span className="block text-sm font-medium">Bir veya daha fazla tasarım yükle</span><input className="mt-3" type="file" multiple accept="application/pdf,image/png,image/webp,image/svg+xml" disabled={busy} onChange={(event) => void upload(event.target.files)} /></label>
    </Container>
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <Container><Heading level="h2">Tasarımlar</Heading><div className="mt-4 flex max-h-[640px] flex-col gap-2 overflow-auto">{designs.map((design) => <button key={design.id} onClick={() => setSelectedId(design.id)} className={`flex items-center gap-3 rounded-lg border p-3 text-left ${selected?.id === design.id ? "border-ui-fg-interactive" : "border-ui-border-base"}`}><img src={design.preview_image_url} alt="" className="h-14 w-14 rounded bg-ui-bg-subtle object-contain"/><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{design.title}</strong><small>{design.is_published ? "Yayında" : "Taslak"} · sıra {design.sort_order + 1}</small></span></button>)}</div></Container>
      {selected && <Container><div className="grid gap-8 xl:grid-cols-2"><div className="space-y-4"><Heading level="h2">Baskı ayarları</Heading>
        <label className="block text-sm">Tasarım adı<input className={fieldClass} value={selected.title} onChange={(e) => setDesigns((rows) => rows.map((row) => row.id === selected.id ? { ...row, title: e.target.value } : row))}/></label>
        {selected.pdf_page_count > 1 && <label className="block text-sm">PDF sayfası ({selected.pdf_page_count})<input className={fieldClass} type="number" min={1} max={selected.pdf_page_count} value={selected.pdf_page} onChange={(e) => setDesigns((rows) => rows.map((row) => row.id === selected.id ? { ...row, pdf_page: Number(e.target.value) } : row))}/></label>}
        <label className="block text-sm">Kıyafet modeli<select className={fieldClass} value={selected.garment_model} onChange={(e) => setDesigns((rows) => rows.map((row) => row.id === selected.id ? { ...row, garment_model: e.target.value as Design["garment_model"] } : row))}><option value="tee">Tişört</option><option value="crewneck">Sweatshirt</option><option value="sweater">Kazak</option></select></label>
        <label className="block text-sm">Kıyafet rengi<input className="ml-3 h-9 w-16 align-middle" type="color" value={selected.garment_color} onChange={(e) => setDesigns((rows) => rows.map((row) => row.id === selected.id ? { ...row, garment_color: e.target.value } : row))}/></label>
        <label className="block text-sm">Baskı yüzeyi<select className={fieldClass} value={selected.print_side} onChange={(e) => setDesigns((rows) => rows.map((row) => row.id === selected.id ? { ...row, print_side: e.target.value as Design["print_side"] } : row))}><option value="front">Ön</option><option value="back">Arka</option></select></label>
        {[["Yatay konum", "print_position_x", -1, 1, .01], ["Dikey konum", "print_position_y", -1, 1, .01], ["Ölçek", "print_scale", .1, 3, .05], ["Döndürme", "print_rotation", -180, 180, 1]].map(([label, key, min, max, step]) => <label key={String(key)} className="block text-sm">{label}: {String(selected[key as keyof Design])}<input className="w-full" type="range" min={Number(min)} max={Number(max)} step={Number(step)} value={Number(selected[key as keyof Design])} onChange={(e) => setDesigns((rows) => rows.map((row) => row.id === selected.id ? { ...row, [String(key)]: Number(e.target.value) } : row))}/></label>)}
        <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => void patch({ title: selected.title, pdfPage: selected.pdf_page, garmentModel: selected.garment_model, garmentColor: selected.garment_color, printSide: selected.print_side, printPositionX: selected.print_position_x, printPositionY: selected.print_position_y, printScale: selected.print_scale, printRotation: selected.print_rotation, isPublished: selected.is_published })}>Kaydet</Button><Button variant="secondary" onClick={() => void patch({ isPublished: !selected.is_published })}>{selected.is_published ? "Yayından kaldır" : "Yayınla"}</Button><Button variant="secondary" onClick={() => void move(-1)}>Yukarı</Button><Button variant="secondary" onClick={() => void move(1)}>Aşağı</Button><Button variant="danger" onClick={() => void remove()}>Sil</Button></div>
      </div><div><Heading level="h2">Canlı baskı önizlemesi</Heading><Text className="mt-2">Askılıkta kumaş dokusuna uygulanan konum, ölçek ve dönüşün editör önizlemesi.</Text><div className="relative mt-5 aspect-[4/5] overflow-hidden rounded-xl bg-[#d8cebe]"><div className="absolute left-1/2 top-1/2 h-[78%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-[22%_22%_8%_8%] shadow-2xl" style={{ backgroundColor: selected.garment_color }}><div className="absolute -left-[23%] top-[8%] h-[32%] w-[34%] -rotate-[25deg] rounded-[40%]" style={{ backgroundColor: selected.garment_color }}/><div className="absolute -right-[23%] top-[8%] h-[32%] w-[34%] rotate-[25deg] rounded-[40%]" style={{ backgroundColor: selected.garment_color }}/><img src={selected.preview_image_url} alt={selected.title} className="absolute left-1/2 top-[42%] max-h-[34%] w-[48%] object-contain" style={{ transform: previewTransform }}/></div></div><Text className="mt-3 text-center">{selected.print_side === "front" ? "Ön görünüm" : "Arka görünüm"}</Text></div></div></Container>}
    </div>{message && <Text role="status">{message}</Text>}
  </div>
}

export default ThreeDGalleryPage
