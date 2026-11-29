"use client"

import { useTranslation } from "@lib/i18n/client"

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { addDtfTransferToCart } from "@lib/data/cart"
import {
  DTF_GARMENT_DISCLAIMER,
  fetchDtfCatalog,
  requestServerDtfQuote,
  saveDtfGangSheet,
  type DtfDimensionUnit,
  type DtfGangSheetLengthTier,
  type DtfPricingRule,
  type DtfVerifiedQuote,
  type SavedGangSheetResponse,
} from "@lib/data/dtf"
import { notifyCartUpdated } from "@lib/util/cart-events"
import {
  autoNestClientGangSheet,
  exportGangSheetTransparentPng,
  getRotatedBoundingBox,
  normalizeRotationDeg,
  snapDraggedGangSheetItem,
  validateClientGangSheet,
  type AlignmentGuide,
  type GangSheetCanvasItem,
  type UploadedSheetArtwork,
} from "./layout-engine"

import { resizeGangSheetItem } from "./resize-item"

const FALLBACK_LENGTH_TIERS: DtfGangSheetLengthTier[] = [
  { length_in: 12, price_cents: 990, label: '22" × 12" (1 ft)' },
  { length_in: 24, price_cents: 1790, label: '22" × 24" (2 ft)' },
  { length_in: 36, price_cents: 2490, label: '22" × 36" (3 ft)' },
  { length_in: 48, price_cents: 3190, label: '22" × 48" (4 ft)' },
  { length_in: 60, price_cents: 3790, label: '22" × 60" (5 ft)' },
  { length_in: 120, price_cents: 6990, label: '22" × 120" (10 ft)' },
]

const BACKDROP_MODES = [
  { code: "grid", label: "content071", hex: "transparent" },
  { code: "anthracite", label: "content072", hex: "#222325" },
  { code: "cream", label: "content073", hex: "#FAF9F6" },
  { code: "gold", label: "content074", hex: "#B29460" },
] as const

const BASE_PX_PER_INCH = 24

function sanitizeSvgToPng(
  svgText: string,
): Promise<{ dataUrl: string; width: number; height: number }> {
  const parser = new DOMParser()
  const doc = parser.parseFromString(svgText, "image/svg+xml")
  if (doc.querySelector("parsererror")) {
    return Promise.reject(new Error("Invalid SVG markup"))
  }
  doc.querySelectorAll("script, foreignObject").forEach((el) => el.remove())
  doc.querySelectorAll("*").forEach((el) => {
    for (const attr of el.getAttributeNames()) {
      if (attr.toLowerCase().startsWith("on")) {
        el.removeAttribute(attr)
      }
    }
  })
  const root = doc.documentElement
  let w = parseFloat(root.getAttribute("width") || "0")
  let h = parseFloat(root.getAttribute("height") || "0")
  if (!w || !h) {
    const vb = root.getAttribute("viewBox")
    if (vb) {
      const nums = vb.split(/[\s,]+/).map(Number)
      if (nums.length === 4 && nums[2] > 0 && nums[3] > 0) {
        w = nums[2]
        h = nums[3]
      }
    }
  }
  if (!w || !h) {
    w = 1200
    h = 1200
  }
  const scale = Math.min(2400 / Math.max(w, h), 3)
  const targetW = Math.max(200, Math.round(w * scale))
  const targetH = Math.max(200, Math.round(h * scale))
  root.setAttribute("width", String(targetW))
  root.setAttribute("height", String(targetH))

  const serialized = new XMLSerializer().serializeToString(doc)
  const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" })
  const blobUrl = URL.createObjectURL(blob)

  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas")
        canvas.width = targetW
        canvas.height = targetH
        const ctx = canvas.getContext("2d")
        if (!ctx) throw new Error("Canvas unavailable")
        ctx.clearRect(0, 0, targetW, targetH)
        ctx.drawImage(img, 0, 0, targetW, targetH)
        resolve({
          dataUrl: canvas.toDataURL("image/png"),
          width: targetW,
          height: targetH,
        })
      } catch (err) {
        reject(err)
      } finally {
        URL.revokeObjectURL(blobUrl)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(blobUrl)
      reject(new Error("Could not rasterize SVG"))
    }
    img.src = blobUrl
  })
}

export default function GangSheetBuilder({
  countryCode,
  carrierVariantId,
}: {
  countryCode: string
  carrierVariantId?: string
}) {
  const { t } = useTranslation()
  const [mobilePanel, setMobilePanel] = useState<"library" | "inspector" | null>(null)
  const [rule, setRule] = useState<DtfPricingRule | null>(null)
  const [unit, setUnit] = useState<DtfDimensionUnit>(countryCode === "tr" ? "cm" : "in")
  const [sheetLengthIn, setSheetLengthIn] = useState<number>(24)
  const [quantity, setQuantity] = useState<number>(1)
  const [artworks, setArtworks] = useState<UploadedSheetArtwork[]>([])
  const [items, setItems] = useState<GangSheetCanvasItem[]>([])
  const [history, setHistory] = useState<GangSheetCanvasItem[][]>([[]])
  const [historyIdx, setHistoryIdx] = useState<number>(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [lockAspect, setLockAspect] = useState<boolean>(true)
  const [proofMode, setProofMode] = useState(false)
  const [quoteRevision, setQuoteRevision] = useState(0)
  const [zoom, setZoom] = useState<number>(1)
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  })
  const [backdrop, setBackdrop] =
    useState<(typeof BACKDROP_MODES)[number]["code"]>("grid")
  const [guides, setGuides] = useState<AlignmentGuide[]>([])
  const [quote, setQuote] = useState<DtfVerifiedQuote | null>(null)
  const [allowLowDpi, setAllowLowDpi] = useState<boolean>(false)
  const [savedSheet, setSavedSheet] = useState<SavedGangSheetResponse | null>(
    null,
  )
  const [busy, setBusy] = useState<boolean>(false)
  const [statusMessage, setStatusMessage] = useState<string>("")

  const fileInputRef = useRef<HTMLInputElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const dragStateRef = useRef<{
    type: "item" | "pan" | "resize"
    originalItem?: GangSheetCanvasItem
    lockAspect?: boolean
    itemId?: string
    startClientX: number
    startClientY: number
    origXIn: number
    origYIn: number
    origPanX: number
    origPanY: number
  } | null>(null)

  const pendingItemsRef = useRef<GangSheetCanvasItem[] | null>(null)

  const sheetWidthIn = rule?.gang_sheet_width_in || 22
  const minMarginIn = rule?.min_margin_in ?? 0.25
  const minGapIn = rule?.min_gap_in ?? 0.25
  const minAcceptableDpi = rule?.min_acceptable_dpi ?? 150
  const targetDpi = rule?.target_dpi ?? 300
  const lengthTiers = rule?.gang_sheet_lengths?.length
    ? rule.gang_sheet_lengths
    : FALLBACK_LENGTH_TIERS

  useEffect(() => {
    let active = true
    fetchDtfCatalog(countryCode)
      .then((catalog) => {
        if (!active || !catalog) return
        setRule(catalog.pricingRule)
      })
      .catch(() => {
        // Keep safe defaults
      })
    return () => {
      active = false
    }
  }, [countryCode])

  useEffect(() => {
    let active = true
    setQuote(null)
    setSavedSheet(null)
    requestServerDtfQuote({
          countryCode,
      productType: "gang_sheet",
      unit: "in",
      width: sheetWidthIn,
      height: sheetLengthIn,
      filmLengthIn: sheetLengthIn,
      quantity,
    })
      .then((res) => {
        if (active) setQuote(res.quote)
      })
      .catch(() => {
        if (active) setQuote(null)
      })
    return () => {
      active = false
    }
  }, [sheetWidthIn, sheetLengthIn, quantity, countryCode, quoteRevision])

  const commitItems = useCallback(
    (nextItems: GangSheetCanvasItem[], pushToHistory = true) => {
      setItems(nextItems)
      setSavedSheet(null)
      setQuote(null)
      setQuoteRevision((revision) => revision + 1)
      if (pushToHistory) {
        setHistory((prev) => {
          const sliced = prev.slice(0, historyIdx + 1)
          const appended = [...sliced, nextItems.map((i) => ({ ...i }))]
          return appended.slice(-50)
        })
        setHistoryIdx((idx) => Math.min(49, idx + 1))
      }
    },
    [historyIdx],
  )

  const handleUndo = useCallback(() => {
    if (historyIdx <= 0) return
    const nextIdx = historyIdx - 1
    const snapshot = history[nextIdx] || []
    setHistoryIdx(nextIdx)
    setItems(snapshot.map((i) => ({ ...i })))
    setSavedSheet(null)
    setQuote(null)
    setQuoteRevision((revision) => revision + 1)
  }, [history, historyIdx])

  const handleRedo = useCallback(() => {
    if (historyIdx >= history.length - 1) return
    const nextIdx = historyIdx + 1
    const snapshot = history[nextIdx] || []
    setHistoryIdx(nextIdx)
    setItems(snapshot.map((i) => ({ ...i })))
    setSavedSheet(null)
    setQuote(null)
    setQuoteRevision((revision) => revision + 1)
  }, [history, historyIdx])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return
      }
      if (e.key === "Escape") setProofMode(false)
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault()
        if (e.shiftKey) handleRedo()
        else handleUndo()
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault()
        handleRedo()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [handleUndo, handleRedo])

  const validation = useMemo(
    () =>
      validateClientGangSheet(items, {
        sheetWidthIn,
        sheetLengthIn,
        minMarginIn,
        minGapIn,
        minAcceptableDpi,
        targetDpi,
      }),
    [
      items,
      sheetWidthIn,
      sheetLengthIn,
      minMarginIn,
      minGapIn,
      minAcceptableDpi,
      targetDpi,
    ],
  )

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) || null,
    [items, selectedId],
  )

  const formatMeasure = (inches: number) =>
    unit === "in"
      ? `${Number(inches.toFixed(2))}"`
      : `${Number((inches * 2.54).toFixed(2))} cm`

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    setStatusMessage("")
    const newlyUploaded: UploadedSheetArtwork[] = []
    const addedCanvasItems: GangSheetCanvasItem[] = []

    for (const file of Array.from(fileList)) {
      if (file.size > 25 * 1024 * 1024) {
        setStatusMessage(t("uploadTooLarge").replace("{file}", file.name))
        continue
      }
      const lower = (file.type || file.name).toLowerCase()
      const isSvg = lower.includes("svg")
      const isPng = lower.includes("png")
      const isJpg = lower.includes("jp")
      const isWebp = lower.includes("webp")
      if (!isSvg && !isPng && !isJpg && !isWebp) {
        setStatusMessage(t("uploadUnsupported").replace("{file}", file.name))
        continue
      }

      try {
        const originalDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = () => reject(new Error("File read error"))
          reader.readAsDataURL(file)
        })
        let dataUrl = ""
        let pixelWidth = 1200
        let pixelHeight = 1200
        let mimeType = "image/png"

        if (isSvg) {
          const text = await file.text()
          const raster = await sanitizeSvgToPng(text)
          dataUrl = raster.dataUrl
          pixelWidth = raster.width
          pixelHeight = raster.height
        } else {
          dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(String(reader.result))
            reader.onerror = () => reject(new Error("File read error"))
            reader.readAsDataURL(file)
          })
          const img = new Image()
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve()
            img.onerror = () => reject(new Error("Corrupt image"))
            img.src = dataUrl
          })
          pixelWidth = Math.max(1, img.naturalWidth || 600)
          pixelHeight = Math.max(1, img.naturalHeight || 600)
          mimeType = isWebp ? "image/webp" : isJpg ? "image/jpeg" : "image/png"
        }

        const aspect = Math.max(0.1, pixelWidth / pixelHeight)
        const defaultWIn = Math.min(
          10,
          Math.max(2, Number((pixelWidth / 300).toFixed(2))),
        )
        const defaultHIn = Math.max(
          0.75,
          Number((defaultWIn / aspect).toFixed(2)),
        )
        const artId = `art_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
        const artEntry: UploadedSheetArtwork = {
          id: artId,
          originalDataUrl,
          originalMimeType: file.type || (isSvg ? "image/svg+xml" : mimeType),
          fileName: file.name,
          mimeType,
          dataUrl,
          pixelWidth,
          pixelHeight,
          aspect,
        }
        newlyUploaded.push(artEntry)

        addedCanvasItems.push({
          id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          artworkId: artId,
          fileName: file.name,
          mimeType,
          dataUrl,
          pixelWidth,
          pixelHeight,
          xIn: minMarginIn,
          yIn: minMarginIn,
          widthIn: defaultWIn,
          heightIn: defaultHIn,
          rotationDeg: 0,
        })
      } catch (err) {
        setStatusMessage(
          err instanceof Error
            ? err.message
            : t("uploadFailed").replace("{file}", file.name),
        )
      }
    }

    if (newlyUploaded.length > 0) {
      setArtworks((prev) => [...prev, ...newlyUploaded])
      const combined = [...items, ...addedCanvasItems]
      const nested = autoNestClientGangSheet(combined, {
        sheetWidthIn,
        minMarginIn,
        minGapIn,
      })
      if (nested.requiredLengthIn > sheetLengthIn) {
        const nextTier = lengthTiers.find(
          (t) => t.length_in >= nested.requiredLengthIn,
        )
        if (nextTier) {
          setSheetLengthIn(nextTier.length_in)
        }
      }
      commitItems(nested.placedItems, true)
      setSelectedId(addedCanvasItems[addedCanvasItems.length - 1].id)
      setStatusMessage(
        t("uploadAdded")
          .replace("{count}", String(addedCanvasItems.length))
          .replace("{width}", String(sheetWidthIn)),
      )
    }
  }

  const handleAutoNest = () => {
    if (!items.length) return
    const nested = autoNestClientGangSheet(items, {
      sheetWidthIn,
      minMarginIn,
      minGapIn,
    })
    if (nested.requiredLengthIn > sheetLengthIn) {
      const nextTier = lengthTiers.find(
        (t) => t.length_in >= nested.requiredLengthIn,
      )
      if (nextTier) {
        setSheetLengthIn(nextTier.length_in)
      }
    }
    commitItems(nested.placedItems, true)
    setStatusMessage(
      t("autoNested")
        .replace("{count}", String(items.length))
        .replace("{length}", nested.requiredLengthIn.toFixed(1)),
    )
  }

  const handleDuplicateSelected = (copies: number) => {
    if (!selectedItem) return
    const clones: GangSheetCanvasItem[] = Array.from(
      { length: copies },
      (_, idx) => ({
        ...selectedItem,
        id: `item_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      }),
    )
    const nested = autoNestClientGangSheet([...items, ...clones], {
      sheetWidthIn,
      minMarginIn,
      minGapIn,
    })
    if (nested.requiredLengthIn > sheetLengthIn) {
      const nextTier = lengthTiers.find(
        (t) => t.length_in >= nested.requiredLengthIn,
      )
      if (nextTier) setSheetLengthIn(nextTier.length_in)
    }
    commitItems(nested.placedItems, true)
    setStatusMessage(t("copiesAdded").replace("{count}", String(copies)))
  }

  const updateSelectedItem = (
    patch: Partial<GangSheetCanvasItem>,
    pushHistoryFlag = true,
  ) => {
    if (!selectedItem) return
    const next = items.map((it) =>
      it.id === selectedItem.id ? { ...it, ...patch } : it,
    )
    commitItems(next, pushHistoryFlag)
  }

  const handleAlignSelected = (
    alignment: "left" | "center" | "right" | "top" | "middle" | "bottom",
  ) => {
    if (!selectedItem) return
    const box = getRotatedBoundingBox(selectedItem)
    let dx = 0
    let dy = 0
    if (alignment === "left") dx = minMarginIn - box.leftIn
    if (alignment === "center") dx = sheetWidthIn / 2 - box.centerXIn
    if (alignment === "right") dx = sheetWidthIn - minMarginIn - box.rightIn
    if (alignment === "top") dy = minMarginIn - box.topIn
    if (alignment === "middle") dy = sheetLengthIn / 2 - box.centerYIn
    if (alignment === "bottom") dy = sheetLengthIn - minMarginIn - box.bottomIn

    updateSelectedItem(
      {
        xIn: Number((selectedItem.xIn + dx).toFixed(3)),
        yIn: Number((selectedItem.yIn + dy).toFixed(3)),
      },
      true,
    )
  }

  const pxPerIn = BASE_PX_PER_INCH * zoom

  const handlePointerMoveCanvas = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag) return
    if (drag.type === "pan") {
      setPanOffset({
        x: drag.origPanX + (e.clientX - drag.startClientX),
        y: drag.origPanY + (e.clientY - drag.startClientY),
      })
      return
    }
    if (drag.type === "resize" && drag.originalItem) {
      const patch = resizeGangSheetItem(
        drag.originalItem,
        (e.clientX - drag.startClientX) / pxPerIn,
        (e.clientY - drag.startClientY) / pxPerIn,
        drag.lockAspect ?? true,
      )
      const next = items.map((item) =>
        item.id === drag.itemId ? { ...item, ...patch } : item,
      )
      pendingItemsRef.current = next
      setItems(next)
      setSavedSheet(null)
      return
    }
    if (drag.type === "item" && drag.itemId) {
      const dxIn = (e.clientX - drag.startClientX) / pxPerIn
      const dyIn = (e.clientY - drag.startClientY) / pxPerIn
      const target = items.find((i) => i.id === drag.itemId)
      if (!target) return
      const candidate: GangSheetCanvasItem = {
        ...target,
        xIn: Number((drag.origXIn + dxIn).toFixed(3)),
        yIn: Number((drag.origYIn + dyIn).toFixed(3)),
      }
      const snapped = snapDraggedGangSheetItem(candidate, items, {
        sheetWidthIn,
        sheetLengthIn,
        minMarginIn,
      })
      setGuides(snapped.guides)
      setItems((prev) =>
        prev.map((it) =>
          it.id === drag.itemId
            ? { ...it, xIn: snapped.xIn, yIn: snapped.yIn }
            : it,
        ),
      )
      setSavedSheet(null)
    }
  }

  const handlePointerUpCanvas = () => {
    const drag = dragStateRef.current
    if (!drag) return
    dragStateRef.current = null
    setGuides([])
    if (drag.type === "item" || drag.type === "resize") {
      commitItems(pendingItemsRef.current ?? items, true)
      pendingItemsRef.current = null
    }
  }

  const handleExportTransparentPng = async () => {
    if (!items.length || busy) return
    setBusy(true)
    setStatusMessage(t("content062"))
    try {
      const exported = await exportGangSheetTransparentPng({
        items,
        sheetWidthIn,
        sheetLengthIn,
        targetDpi,
      })
      const a = document.createElement("a")
      a.href = exported.dataUrl
      a.download = `nizamlar-gang-sheet-${sheetWidthIn}x${sheetLengthIn}in-transparent.png`
      a.click()
      setStatusMessage(
        t("pngExported")
          .replace("{width}", String(exported.pixelWidth))
          .replace("{height}", String(exported.pixelHeight)),
      )
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : t("content063"))
    } finally {
      setBusy(false)
    }
  }

  const handleExportDraftJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            nizamlarGangSheet: "v1.0",
            disclaimer: DTF_GARMENT_DISCLAIMER,
            sheetWidthIn,
            sheetLengthIn,
            quantity,
            items: items.map((i) => ({
              id: i.id,
              artworkId: i.artworkId,
              fileName: i.fileName,
              mimeType: i.mimeType,
              pixelWidth: i.pixelWidth,
              pixelHeight: i.pixelHeight,
              xIn: i.xIn,
              yIn: i.yIn,
              widthIn: i.widthIn,
              heightIn: i.heightIn,
              rotationDeg: i.rotationDeg,
            })),
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `nizamlar-gang-sheet-${sheetWidthIn}x${sheetLengthIn}in.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const persistGangSheetOnServer =
    async (): Promise<SavedGangSheetResponse | null> => {
      if (!items.length || busy) return null
      if (!validation.isValid) {
        setStatusMessage(t("content064"))
        return null
      }
      if (validation.lowDpiIds.length > 0 && !allowLowDpi) {
        setStatusMessage(t("content065"))
        return null
      }

      setBusy(true)
      setStatusMessage(t("content066"))
      try {
        const needsServerRender = sheetWidthIn * targetDpi > 16384 ||
          sheetLengthIn * targetDpi > 16384 ||
          sheetWidthIn * sheetLengthIn * targetDpi ** 2 > 60000000
        const exported = needsServerRender ? null : await exportGangSheetTransparentPng({
          items,
          sheetWidthIn,
          sheetLengthIn,
          targetDpi,
        })
        const saved = await saveDtfGangSheet({
          countryCode,
          originals: artworks.filter((art) => items.some((item) => item.artworkId === art.id)).map((art) => ({ artworkId: art.id, fileName: art.fileName, mimeType: art.originalMimeType || art.mimeType, fileBase64: art.originalDataUrl || art.dataUrl })),
          productHandle: "dtf-gang-sheet",
          sheetWidthIn,
          sheetLengthIn,
          quantity,
          items: items.map((i) => ({
            id: i.id,
            artworkId: i.artworkId,
            fileName: i.fileName,
            mimeType: i.mimeType,
            pixelWidth: i.pixelWidth,
            pixelHeight: i.pixelHeight,
            xIn: i.xIn,
            yIn: i.yIn,
            widthIn: i.widthIn,
            heightIn: i.heightIn,
            rotationDeg: i.rotationDeg,
          })),
          renderMode: needsServerRender ? "server_segmented" : "client_png",
          productionPrintPngBase64: exported?.dataUrl,
          previewGarmentColor: backdrop,
          allowLowDpi,
        })
        setSavedSheet(saved)
        setQuote(saved.quote)
        setStatusMessage(t("sheetSaved"))
        return saved
      } catch (err) {
        setStatusMessage(err instanceof Error ? err.message : t("content067"))
        return null
      } finally {
        setBusy(false)
      }
    }

  const handleAddGangSheetToCart = async () => {
    if (!carrierVariantId) {
      setStatusMessage(t("content068"))
      return
    }
    let currentSaved = savedSheet
    if (!currentSaved) {
      currentSaved = await persistGangSheetOnServer()
      if (!currentSaved) return
    }

    setBusy(true)
    setStatusMessage(t("content069"))
    try {
      await addDtfTransferToCart({
        variantId: carrierVariantId,
        productType: "gang_sheet",
        unit: "in",
        width: sheetWidthIn,
        height: sheetLengthIn,
        filmLengthIn: sheetLengthIn,
        quantity,
        designAssetId: currentSaved.designAsset.id,
        quoteSignature: currentSaved.quoteSignature,
        countryCode,
      })
      notifyCartUpdated()
      setStatusMessage(t("sheetCartAdded").replace("{count}", String(quantity)))
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : t("content070"))
    } finally {
      setBusy(false)
    }
  }

  const sheetWidthPx = Math.round(sheetWidthIn * pxPerIn)
  const sheetHeightPx = Math.round(sheetLengthIn * pxPerIn)
  const activeBackdrop =
    BACKDROP_MODES.find((b) => b.code === backdrop) || BACKDROP_MODES[0]

  return (
    <section
      data-testid="gang-sheet-builder-page"
      className="min-h-screen bg-brand-cream-light text-brand-anthracite py-4 px-3 sm:px-5"
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        data-testid="gang-sheet-file-input"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
        className="sr-only"
        onChange={(e) => {
          void handleUploadFiles(e.target.files)
          e.target.value = ""
        }}
      />

      {/* Editorial Header */}
      <div className="mx-auto max-w-[1440px] mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-brand-stone pb-5">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-brand-brown block mb-1">
            {t("content033")}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-anthracite tracking-tight">
            {t("gangHeading")} ({sheetWidthIn}&quot;)
          </h1>
          <p
            data-testid="gang-sheet-disclaimer"
            className="mt-1.5 inline-flex items-center gap-2 rounded-md bg-brand-anthracite px-3 py-1 text-xs font-bold text-brand-cream-light border border-brand-gold"
          >
            {t("contentDisclaimer")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {rule && !rule.printer_rip_verified && (
            <span
              data-testid="gang-sheet-rip-notice"
              className="rounded-md border border-brand-gold/60 bg-brand-white px-3 py-1.5 text-[11px] font-semibold text-brand-brown-dark"
            >
              {t("gangRipNotice").replace("{width}", String(sheetWidthIn))}
            </span>
          )}
          <div className="rounded-xl bg-brand-anthracite px-4 py-2.5 text-brand-cream-light border border-brand-gold shadow-sm">
            <span className="text-[10px] uppercase tracking-wider text-brand-gold block font-bold">
              {t("content034")}
            </span>
            <strong
              data-testid="gang-sheet-live-price"
              className="text-lg font-extrabold"
            >
              {quote ? `${quote.subtotalFormatted} ${quote.currencyCode}` : t("content052")}
            </strong>
          </div>
        </div>
      </div>

      {!rule && <p role="status" className="mx-auto max-w-[1440px] mb-4 text-sm text-brand-brown">{t("dtfPricePending")}</p>}
      {/* Main 3-Column Builder Grid */}
      <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* LEFT COLUMN: Sheet Config & Multi-Image Upload Library */}
        <aside className={`${mobilePanel === "library" ? "fixed bottom-16 inset-x-0 z-50 max-h-[70dvh] overflow-y-auto p-4 bg-brand-cream-light shadow-xl flex" : "hidden"} lg:static lg:max-h-none lg:overflow-visible lg:p-0 lg:shadow-none lg:flex lg:col-span-3 flex-col gap-4`}>
          <div className="rounded-2xl border border-brand-stone bg-brand-white p-4 shadow-xs flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-brand-brown">
                {t("content035")}
              </h2>
              <div className="flex rounded-md border border-brand-stone overflow-hidden text-[11px] font-bold">
                {(["in", "cm"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    aria-pressed={unit === u}
                    onClick={() => setUnit(u)}
                    className={`px-2.5 py-1 ${
                      unit === u
                        ? "bg-brand-anthracite text-brand-cream-light"
                        : "bg-brand-cream-light text-brand-brown-dark"
                    }`}
                  >
                    {u.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-1 text-xs font-bold text-brand-anthracite">
              <span>
                {sheetWidthIn}&quot; {t("gangFilmLength")}
              </span>
              <select
                value={sheetLengthIn}
                data-testid="gang-sheet-length-select"
                onChange={(e) => {
                  setSheetLengthIn(Number(e.target.value))
                  setSavedSheet(null)
                }}
                className="rounded-lg border border-brand-stone bg-brand-cream-light px-3 py-2 text-xs font-bold text-brand-anthracite"
              >
                {lengthTiers.map((tier) => (
                  <option key={tier.length_in} value={tier.length_in}>
                    {formatMeasure(sheetWidthIn)} × {formatMeasure(tier.length_in)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-bold text-brand-anthracite">
              <span>{t("content036")}</span>
              <input
                type="number"
                min={1}
                max={1000}
                value={quantity}
                data-testid="gang-sheet-qty-input"
                onChange={(e) => {
                  setQuantity(
                    Math.max(
                      1,
                      Math.min(1000, Math.floor(Number(e.target.value) || 1)),
                    ),
                  )
                  setSavedSheet(null)
                }}
                className="rounded-lg border border-brand-stone bg-brand-cream-light px-3 py-2 text-xs font-bold text-brand-anthracite"
              />
            </label>
          </div>

          {/* Upload Dropzone & Artwork Bin */}
          <div className="rounded-2xl border border-brand-stone bg-brand-white p-4 shadow-xs flex flex-col gap-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-brand-brown">
              {t("content037")}
            </h2>
            <button
              type="button"
              data-testid="gang-sheet-upload-btn"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                void handleUploadFiles(e.dataTransfer.files)
              }}
              className="w-full rounded-xl border-2 border-dashed border-brand-gold bg-brand-cream-light/70 hover:bg-brand-cream p-4 text-center transition"
            >
              <span className="block text-lg font-bold text-brand-gold">+</span>
              <strong className="block text-xs font-extrabold text-brand-anthracite">
                {t("content038")}
              </strong>
              <span className="text-[11px] text-brand-brown-dark">
                {t("content039")}
              </span>
            </button>

            {artworks.length > 0 && (
              <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
                {artworks.map((art) => (
                  <div
                    key={art.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-brand-stone bg-brand-cream-light p-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={art.dataUrl}
                        alt={art.fileName}
                        className="h-9 w-9 rounded object-contain bg-brand-white border border-brand-stone shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-brand-anthracite">
                          {art.fileName}
                        </p>
                        <p className="text-[10px] font-mono text-brand-brown">
                          {art.pixelWidth}×{art.pixelHeight}px
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const defaultWIn = Math.min(
                          10,
                          Math.max(
                            2,
                            Number((art.pixelWidth / 300).toFixed(2)),
                          ),
                        )
                        const nextItem: GangSheetCanvasItem = {
                          id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                          artworkId: art.id,
                          fileName: art.fileName,
                          mimeType: art.mimeType,
                          dataUrl: art.dataUrl,
                          pixelWidth: art.pixelWidth,
                          pixelHeight: art.pixelHeight,
                          xIn: minMarginIn,
                          yIn: minMarginIn,
                          widthIn: defaultWIn,
                          heightIn: Number(
                            (defaultWIn / art.aspect).toFixed(2),
                          ),
                          rotationDeg: 0,
                        }
                        const nested = autoNestClientGangSheet(
                          [...items, nextItem],
                          { sheetWidthIn, minMarginIn, minGapIn },
                        )
                        commitItems(nested.placedItems, true)
                        setSelectedId(nextItem.id)
                      }}
                      className="rounded bg-brand-anthracite px-2.5 py-1 text-[11px] font-bold text-brand-cream-light hover:bg-brand-brown shrink-0"
                    >
                      {t("content040")}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER COLUMN: Interactive Rulers, Toolbar & Gang Sheet Canvas */}
        <div className="lg:col-span-6 flex flex-col gap-3">
          {/* Builder Action Toolbar */}
          <div className="rounded-xl border border-brand-stone bg-brand-white p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="gang-auto-place"
                disabled={!items.length || busy}
                onClick={handleAutoNest}
                className="rounded-lg bg-brand-anthracite px-3 py-1.5 text-xs font-bold text-brand-cream-light border border-brand-gold disabled:opacity-40"
              >
                {t("content041")}
              </button>
              <button
                type="button"
                data-testid="gang-undo"
                disabled={historyIdx <= 0 || busy}
                onClick={handleUndo}
                className="rounded-lg border border-brand-stone bg-brand-cream-light px-2.5 py-1.5 text-xs font-bold text-brand-anthracite disabled:opacity-40"
              >
                {t("content042")}
              </button>
              <button
                type="button"
                data-testid="gang-redo"
                disabled={historyIdx >= history.length - 1 || busy}
                onClick={handleRedo}
                className="rounded-lg border border-brand-stone bg-brand-cream-light px-2.5 py-1.5 text-xs font-bold text-brand-anthracite disabled:opacity-40"
              >
                {t("content043")}
              </button>
            </div>

            <button
              type="button"
              data-testid="gang-proof-toggle"
              aria-pressed={proofMode}
              onClick={() => {
                setProofMode((current) => !current)
                setGuides([])
              }}
              className="rounded-lg border border-brand-gold bg-brand-white px-3 py-1.5 text-xs font-bold"
            >
              {t(proofMode ? "dtfExitProof" : "dtfProof")}
            </button>
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <button
                type="button"
                aria-label={t("content053")}
                onClick={() =>
                  setZoom((z) => Math.max(0.01, Number((z - 0.15).toFixed(2))))
                }
                className="rounded border border-brand-stone bg-brand-cream-light px-2 py-1"
              >
                −
              </button>
              <span className="font-mono text-[11px] px-1">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label={t("content054")}
                onClick={() =>
                  setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))
                }
                className="rounded border border-brand-stone bg-brand-cream-light px-2 py-1"
              >
                +
              </button>
              <button
                type="button"
                data-testid="gang-fit-screen"
                onClick={() => {
                  const viewport = viewportRef.current
                  if (!viewport) return
                  const fit = Math.min((viewport.clientWidth - 96) / (sheetWidthIn * BASE_PX_PER_INCH), (viewport.clientHeight - 96) / (sheetLengthIn * BASE_PX_PER_INCH), 2.2)
                  setZoom(Math.max(0.01, fit))
                  setPanOffset({ x: 0, y: 0 })
                  viewport.scrollTo({ left: 0, top: 0 })
                }}
                className="rounded border border-brand-stone bg-brand-cream-light px-2 py-1 text-[11px]"
              >
                {t("dtfFitScreen")}
              </button>
            </div>
          </div>

          {/* Preview Fabric Backdrop Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div style={{ display: proofMode ? "none" : undefined }} className="flex items-center gap-1.5">
              <span className="font-bold text-brand-brown">
                {t("dtfBackdrop")}:
              </span>
              {BACKDROP_MODES.map((m) => (
                <button
                  key={m.code}
                  type="button"
                  onClick={() => setBackdrop(m.code)}
                  className={`rounded-md px-2 py-0.5 font-semibold border ${
                    backdrop === m.code
                      ? "border-brand-gold bg-brand-anthracite text-brand-cream-light"
                      : "border-brand-stone bg-brand-white text-brand-anthracite"
                  }`}
                >
                  {t(m.label)}
                </button>
              ))}
            </div>
            <span className="font-mono font-bold text-brand-brown-dark">
              {t("dtfUtilization")}: {validation.utilizationPercent}% ({items.length})
            </span>
          </div>

          {/* Interactive Rulers + Sheet Viewport */}
          <div
            ref={viewportRef}
            data-testid="gang-sheet-viewport"
            onPointerMove={handlePointerMoveCanvas}
            onPointerUp={handlePointerUpCanvas}
            onPointerCancel={handlePointerUpCanvas}
            onPointerLeave={() => {
              if (dragStateRef.current?.type !== "resize") handlePointerUpCanvas()
            }}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedId(null)
                dragStateRef.current = {
                  type: "pan",
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origXIn: 0,
                  origYIn: 0,
                  origPanX: panOffset.x,
                  origPanY: panOffset.y,
                }
              }
            }}
            className="relative h-[580px] overflow-auto rounded-2xl border border-brand-stone bg-[#EAE6DD] p-6 select-none"
          >
            <div
              style={{
                transform: `translate(${panOffset.x}px, ${panOffset.y}px)`,
              }}
              className="inline-block"
            >
              {/* Top Horizontal Ruler */}
              <div
                data-testid="gang-sheet-ruler-top"
                hidden={proofMode}
                style={{ width: `${sheetWidthPx}px`, display: proofMode ? "none" : undefined }}
                className="ml-6 h-6 flex items-end border-b border-brand-anthracite/40 text-[9px] font-mono text-brand-anthracite relative"
              >
                {Array.from(
                  { length: Math.floor(sheetWidthIn / 2) + 1 },
                  (_, idx) => idx * 2,
                ).map((inchTick) => (
                  <span
                    key={inchTick}
                    style={{ left: `${inchTick * pxPerIn}px` }}
                    className="absolute bottom-0.5 -translate-x-1/2"
                  >
                    {formatMeasure(inchTick)}
                  </span>
                ))}
              </div>

              <div className="flex">
                {/* Left Vertical Ruler */}
                <div
                  hidden={proofMode}
                  style={{ height: `${sheetHeightPx}px`, display: proofMode ? "none" : undefined }}
                  className="w-6 border-r border-brand-anthracite/40 text-[9px] font-mono text-brand-anthracite relative shrink-0"
                >
                  {Array.from(
                    { length: Math.floor(sheetLengthIn / 4) + 1 },
                    (_, idx) => idx * 4,
                  ).map((inchTick) => (
                    <span
                      key={inchTick}
                      style={{ top: `${inchTick * pxPerIn}px` }}
                      className="absolute right-1 -translate-y-1/2"
                    >
                      {inchTick}
                    </span>
                  ))}
                </div>

                {/* Actual Sheet Film Surface */}
                <div
                  data-testid="gang-sheet-surface"
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setSelectedId(null)
                  }}
                  style={{
                    width: `${sheetWidthPx}px`,
                    height: `${sheetHeightPx}px`,
                    backgroundColor:
                      (proofMode || activeBackdrop.code === "grid")
                        ? "#FFFFFF"
                        : activeBackdrop.hex,
                    backgroundImage:
                      (proofMode || activeBackdrop.code === "grid")
                        ? "linear-gradient(45deg, #e5e2dc 25%, transparent 25%), linear-gradient(-45deg, #e5e2dc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e2dc 75%), linear-gradient(-45deg, transparent 75%, #e5e2dc 75%)"
                        : undefined,
                    backgroundSize:
                      (proofMode || activeBackdrop.code === "grid") ? "16px 16px" : undefined,
                    backgroundPosition:
                      (proofMode || activeBackdrop.code === "grid")
                        ? "0 0, 0 8px, 8px -8px, -8px 0px"
                        : undefined,
                  }}
                  className="relative shadow-lg border border-brand-anthracite overflow-hidden"
                >
                  {/* Safe Margin Dashed Guide */}
                  <div
                    data-testid="gang-sheet-safe-margin"
                    hidden={proofMode}
                    style={{
                      left: `${minMarginIn * pxPerIn}px`,
                      top: `${minMarginIn * pxPerIn}px`,
                      right: `${minMarginIn * pxPerIn}px`,
                      bottom: `${minMarginIn * pxPerIn}px`,
                    }}
                    className="pointer-events-none absolute border border-dashed border-brand-gold/70"
                  />

                  {/* Live Snap Alignment Guides */}
                  {!proofMode && guides.map((g, idx) =>
                    g.axis === "vertical" ? (
                      <div
                        key={`v_${idx}`}
                        style={{ left: `${g.positionIn * pxPerIn}px` }}
                        className="pointer-events-none absolute top-0 bottom-0 w-px bg-brand-gold z-30"
                      />
                    ) : (
                      <div
                        key={`h_${idx}`}
                        style={{ top: `${g.positionIn * pxPerIn}px` }}
                        className="pointer-events-none absolute left-0 right-0 h-px bg-brand-gold z-30"
                      />
                    ),
                  )}

                  {/* Placed Transfer Artworks */}
                  {items.map((item) => {
                    const isSelected = item.id === selectedId
                    const hasIssue =
                      validation.overlapIds.includes(item.id) ||
                      validation.outOfBoundsIds.includes(item.id) ||
                      validation.marginViolationIds.includes(item.id)
                    return (
                      <div
                        key={item.id}
                        data-testid={`gang-sheet-item-${item.id}`}
                        onPointerDown={(e) => {
                          e.stopPropagation()
                          if (proofMode) return
                          pendingItemsRef.current = null
                          setSelectedId(item.id)
                          dragStateRef.current = {
                            type: "item",
                            itemId: item.id,
                            startClientX: e.clientX,
                            startClientY: e.clientY,
                            origXIn: item.xIn,
                            origYIn: item.yIn,
                            origPanX: panOffset.x,
                            origPanY: panOffset.y,
                          }
                        }}
                        style={{
                          left: `${item.xIn * pxPerIn}px`,
                          top: `${item.yIn * pxPerIn}px`,
                          width: `${item.widthIn * pxPerIn}px`,
                          height: `${item.heightIn * pxPerIn}px`,
                          transform: `rotate(${item.rotationDeg}deg)`,
                        }}
                        className={`absolute ${proofMode ? "" : "cursor-move"} transition-shadow ${
                          proofMode
                            ? ""
                            : hasIssue
                            ? "ring-2 ring-[#BE123C] bg-[#BE123C]/10"
                            : isSelected
                              ? "ring-2 ring-brand-gold shadow-md"
                              : "hover:ring-1 hover:ring-brand-brown"
                        }`}
                      >
                        <img
                          src={item.dataUrl}
                          alt={item.fileName}
                          draggable={false}
                          className="w-full h-full object-fill pointer-events-none"
                        />
                        {isSelected && !proofMode && (
                          <button
                            type="button"
                            data-testid="gang-resize-handle"
                            aria-label={t("dtfResizeArtwork")}
                            onPointerDown={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              e.currentTarget.setPointerCapture(e.pointerId)
                              pendingItemsRef.current = null
                              dragStateRef.current = {
                                type: "resize",
                                itemId: item.id,
                                originalItem: { ...item },
                                lockAspect,
                                startClientX: e.clientX,
                                startClientY: e.clientY,
                                origXIn: item.xIn,
                                origYIn: item.yIn,
                                origPanX: panOffset.x,
                                origPanY: panOffset.y,
                              }
                            }}
                            className="absolute -right-2 -bottom-2 h-5 w-5 rounded-sm border-2 border-white bg-brand-gold cursor-nwse-resize touch-none z-40"
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Selected Item Transform, Collision Report & Checkout */}
        <aside className={`${mobilePanel === "inspector" ? "fixed bottom-16 inset-x-0 z-50 max-h-[70dvh] overflow-y-auto p-4 bg-brand-cream-light shadow-xl flex" : "hidden"} lg:static lg:max-h-none lg:overflow-visible lg:p-0 lg:shadow-none lg:flex lg:col-span-3 flex-col gap-4`}>
          {/* Selected Item Inspector */}
          <div data-testid="gang-transform-inspector" style={{ display: proofMode ? "none" : undefined }} className="rounded-2xl border border-brand-stone bg-brand-white p-4 shadow-xs flex flex-col gap-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-brand-brown">
              {t("content045")}
            </h2>

            {selectedItem ? (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold truncate max-w-[160px]">
                    {selectedItem.fileName}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-brand-gold">
                    {validation.itemDpiMap[selectedItem.id] || 300} DPI
                  </span>
                </div>

                {/* Duplicate Quick Buttons */}
                <div className="grid grid-cols-3 gap-1.5">
                  {[1, 5, 10].map((count) => (
                    <button
                      key={count}
                      type="button"
                      data-testid={`gang-duplicate-${count}`}
                      onClick={() => handleDuplicateSelected(count)}
                      className="rounded-md border border-brand-stone bg-brand-cream-light hover:border-brand-gold py-1.5 text-xs font-bold text-brand-anthracite"
                    >
                      +{count} {t("gangCopy")}
                    </button>
                  ))}
                </div>

                {/* Scale Width & Height */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-brand-brown-dark">
                    {t("gangDimensions")} ({unit})
                  </span>
                  <label className="flex items-center gap-1 text-[10px] font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={lockAspect}
                      onChange={(e) => setLockAspect(e.target.checked)}
                    />
                    {t("content046")}
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-0.5 text-[10px] font-bold">
                    <span>
                      {t("gangWidth")} ({unit})
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min={0.5}
                      max={55}
                      value={
                        unit === "in"
                          ? selectedItem.widthIn
                          : Number((selectedItem.widthIn * 2.54).toFixed(2))
                      }
                      onChange={(e) => {
                        const raw = Math.max(0.5, Number(e.target.value) || 0.5)
                        const nextWIn =
                          unit === "in" ? raw : Number((raw / 2.54).toFixed(3))
                        const ratio =
                          selectedItem.widthIn /
                          Math.max(0.1, selectedItem.heightIn)
                        const nextHIn = lockAspect
                          ? Number((nextWIn / ratio).toFixed(3))
                          : selectedItem.heightIn
                        updateSelectedItem(
                          { widthIn: nextWIn, heightIn: nextHIn },
                          true,
                        )
                      }}
                      className="rounded border border-brand-stone bg-brand-cream-light px-2 py-1.5 text-xs font-bold"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 text-[10px] font-bold">
                    <span>
                      {t("gangHeight")} ({unit})
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min={0.5}
                      max={300}
                      value={
                        unit === "in"
                          ? selectedItem.heightIn
                          : Number((selectedItem.heightIn * 2.54).toFixed(2))
                      }
                      onChange={(e) => {
                        const raw = Math.max(0.5, Number(e.target.value) || 0.5)
                        const nextHIn =
                          unit === "in" ? raw : Number((raw / 2.54).toFixed(3))
                        const ratio =
                          selectedItem.widthIn /
                          Math.max(0.1, selectedItem.heightIn)
                        const nextWIn = lockAspect
                          ? Number((nextHIn * ratio).toFixed(3))
                          : selectedItem.widthIn
                        updateSelectedItem(
                          { widthIn: nextWIn, heightIn: nextHIn },
                          true,
                        )
                      }}
                      className="rounded border border-brand-stone bg-brand-cream-light px-2 py-1.5 text-xs font-bold"
                    />
                  </label>
                </div>

                {/* Rotation */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span>{t("content047")}</span>
                    <span className="font-mono">
                      {selectedItem.rotationDeg}°
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedItem(
                          {
                            rotationDeg: normalizeRotationDeg(
                              selectedItem.rotationDeg - 90,
                            ),
                          },
                          true,
                        )
                      }
                      className="rounded border border-brand-stone bg-brand-cream-light py-1 text-xs font-bold"
                    >
                      −90°
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedItem({ rotationDeg: 0 }, true)
                      }
                      className="rounded border border-brand-stone bg-brand-cream-light py-1 text-xs font-bold"
                    >
                      0°
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedItem(
                          {
                            rotationDeg: normalizeRotationDeg(
                              selectedItem.rotationDeg + 90,
                            ),
                          },
                          true,
                        )
                      }
                      className="rounded border border-brand-stone bg-brand-cream-light py-1 text-xs font-bold"
                    >
                      +90°
                    </button>
                  </div>
                </div>

                {/* Sheet Alignment Buttons */}
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {(
                    [
                      ["left", "alignL"],
                      ["center", "centerX"],
                      ["right", "alignR"],
                      ["top", "alignT"],
                      ["middle", "centerY"],
                      ["bottom", "alignB"],
                    ] as const
                  ).map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleAlignSelected(code)}
                      className="rounded border border-brand-stone bg-brand-cream-light py-1 text-[11px] font-semibold hover:border-brand-gold"
                    >
                      {t(label)}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    commitItems(
                      items.filter((i) => i.id !== selectedItem.id),
                      true,
                    )
                    setSelectedId(null)
                  }}
                  className="mt-1 w-full rounded-lg border border-[#FECDD3] bg-[#FFF1F2] py-1.5 text-xs font-bold text-[#BE123C]"
                >
                  {t("content048")}
                </button>
              </>
            ) : (
              <p className="text-xs text-brand-brown-dark leading-relaxed">
                {t("gangSelectHelp")}
              </p>
            )}
          </div>

          {/* Live Validation & Export / Cart Panel */}
          <div
            data-testid="gang-sheet-validation-panel"
            className="rounded-2xl border border-brand-stone bg-brand-white p-4 shadow-xs flex flex-col gap-3"
          >
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-brand-brown">
              {t("content049")}
            </h2>

            <div className="rounded-xl bg-brand-cream-light border border-brand-stone p-3 text-xs flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span>{t("content050")}</span>
                <strong
                  className={
                    validation.overlapIds.length > 0
                      ? "text-[#BE123C]"
                      : "text-[#15803d]"
                  }
                >
                  {validation.overlapIds.length === 0
                    ? t("content055")
                    : `${validation.overlapIds.length} ${t("gangOverlapping")}`}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>
                  {t("gangBounds")} ({minMarginIn}&quot;):
                </span>
                <strong
                  className={
                    validation.outOfBoundsIds.length +
                      validation.marginViolationIds.length >
                    0
                      ? "text-[#BE123C]"
                      : "text-[#15803d]"
                  }
                >
                  {validation.outOfBoundsIds.length +
                    validation.marginViolationIds.length ===
                  0
                    ? t("content056")
                    : t("content057")}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>
                  {t("gangGap")} ({minGapIn}&quot;):
                </span>
                <strong className="text-brand-anthracite">
                  {validation.gapViolationIds.length === 0
                    ? t("content058")
                    : `${validation.gapViolationIds.length} ${t("gangTight")}`}
                </strong>
              </div>
            </div>

            {validation.lowDpiIds.length > 0 && (
              <label className="flex items-start gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-2.5 text-[11px] text-[#BE123C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowLowDpi}
                  onChange={(e) => setAllowLowDpi(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  {t("gangApproveLowDpi")} ({validation.lowDpiIds.length} / &lt;
                  {minAcceptableDpi} DPI)
                </span>
              </label>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!items.length || busy}
                  onClick={handleExportDraftJson}
                  className="rounded-lg border border-brand-stone bg-brand-cream-light py-2 text-[11px] font-bold text-brand-anthracite disabled:opacity-40"
                >
                  {t("content051")}
                </button>
                <button
                  type="button"
                  data-testid="gang-export-png"
                  disabled={!items.length || busy}
                  onClick={() => void handleExportTransparentPng()}
                  className="rounded-lg border border-brand-gold bg-brand-white py-2 text-[11px] font-bold text-brand-anthracite disabled:opacity-40"
                >
                  PNG ↗
                </button>
              </div>

              <button
                type="button"
                data-testid="gang-save-server"
                disabled={!rule || !quote || !items.length || !validation.isValid || busy}
                onClick={() => void persistGangSheetOnServer()}
                className="w-full rounded-lg border border-brand-anthracite bg-brand-white py-2 text-xs font-bold text-brand-anthracite hover:bg-brand-cream disabled:opacity-40"
              >
                {busy ? t("content059") : t("content060")}
              </button>

              <button
                type="button"
                data-testid="gang-add-to-cart"
                disabled={!rule || !quote || !items.length || !validation.isValid || busy}
                onClick={() => void handleAddGangSheetToCart()}
                className="w-full rounded-lg border border-brand-gold bg-brand-anthracite hover:bg-brand-brown py-3 text-xs font-extrabold text-brand-cream-light shadow-md disabled:opacity-40"
              >
                {busy
                  ? t("content061")
                  : `${t("gangAdd")} · ${
                      quote ? `${quote.subtotalFormatted} ${quote.currencyCode}` : "…"
                    }`}
              </button>
            </div>

            {statusMessage && (
              <p
                role="status"
                data-testid="gang-sheet-status"
                className="text-xs font-semibold text-brand-brown-dark leading-snug"
              >
                {statusMessage}
              </p>
            )}
          </div>
        </aside>
      </div>
      <div className="lg:hidden sticky bottom-0 z-50 bg-brand-anthracite text-brand-cream-light rounded-lg flex gap-2 p-2 mt-4">
        <button type="button" aria-expanded={mobilePanel === "library"} onClick={() => setMobilePanel(mobilePanel === "library" ? null : "library")} className="flex-1 p-3 text-xs font-bold">{t("dtfLibrary")}</button>
        <button type="button" aria-expanded={mobilePanel === "inspector"} onClick={() => setMobilePanel(mobilePanel === "inspector" ? null : "inspector")} className="flex-1 p-3 text-xs font-bold">{t("dtfInspector")}</button>
        {mobilePanel && <button type="button" onClick={() => setMobilePanel(null)} className="px-3" aria-label={t("dtfClosePanel")}>×</button>}
      </div>
    </section>
  )
}
