"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import { useEffect, useMemo, useRef, useState } from "react"
import { getLogoPrintForGarment } from "@lib/3d/product"
import type { ClothesRackItem } from "./clothes-rack"

const ClothesRack = dynamic(
  () => import("./clothes-rack").then((module) => module.ClothesRack),
  { ssr: false },
)

const garments: ClothesRackItem[] = [
  {
    name: "Nizamlar DTF Atelier · Krem",
    kind: "tee",
    colour: "#F3EFE7",
    print: getLogoPrintForGarment("tee", "Krem"),
  },
  {
    name: "Nizamlar DTF Atelier · Antrasit",
    kind: "crewneck",
    colour: "#25272A",
    print: getLogoPrintForGarment("crewneck", "Antrasit"),
  },
  {
    name: "Nizamlar DTF Atelier · Kahve",
    kind: "sweater",
    colour: "#49372E",
    print: getLogoPrintForGarment("sweater", "Koyu Kahve"),
  },
  {
    name: "Nizamlar DTF Atelier · Siyah",
    kind: "tee",
    colour: "#18191B",
    print: getLogoPrintForGarment("tee", "Siyah"),
  },
  {
    name: "Nizamlar DTF Atelier · Gold",
    kind: "crewneck",
    colour: "#B29460",
    print: getLogoPrintForGarment("crewneck", "Bej"),
  },
  {
    name: "Nizamlar DTF Atelier · Taş",
    kind: "sweater",
    colour: "#D8CEBE",
    print: getLogoPrintForGarment("sweater", "Krem Taş"),
  },
]

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas")
    return Boolean(
      canvas.getContext("webgl2") || canvas.getContext("webgl"),
    )
  } catch {
    return false
  }
}

export default function HomeBrandExperience({
  countryCode,
}: {
  countryCode: string
}) {
  const sectionRef = useRef<HTMLElement>(null)
  const [nearViewport, setNearViewport] = useState(false)
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null)
  const [galleryGarments, setGalleryGarments] = useState<ClothesRackItem[] | null>(null)

  useEffect(() => {
    setWebglAvailable(supportsWebGL())
    const section = sectionRef.current
    if (!section || !("IntersectionObserver" in window)) {
      setNearViewport(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNearViewport(true)
          observer.disconnect()
        }
      },
      { rootMargin: "240px 0px", threshold: 0.01 },
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!nearViewport) return
    const controller = new AbortController()
    const backendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
    const publishableKey = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
    fetch(`${backendUrl}/store/3d-gallery`, {
      cache: "no-store",
      signal: controller.signal,
      headers: publishableKey ? { "x-publishable-api-key": publishableKey } : undefined,
    })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Gallery unavailable")))
      .then((payload: { designs?: Array<Record<string, unknown>> }) => {
        const items = (payload.designs || []).map((design) => {
          const textureUrl = new URL(String(design.textureUrl), backendUrl)
          const image = textureUrl.origin === new URL(backendUrl).origin && textureUrl.pathname.startsWith("/static/")
            ? `/medusa-static/${textureUrl.pathname.slice("/static/".length)}`
            : textureUrl.toString()
          return ({
          name: String(design.title),
          kind: (design.garmentModel === "crewneck" || design.garmentModel === "sweater" ? design.garmentModel : "tee") as "tee" | "crewneck" | "sweater",
          colour: String(design.garmentColor || "#222325"),
          image,
          imagePlacement: {
            side: design.printSide === "back" ? "back" as const : "front" as const,
            x: Number(design.printPositionX || 0),
            y: Number(design.printPositionY || 0),
            scale: Number(design.printScale || 1),
            rotation: Number(design.printRotation || 0),
          },
          })
        })
        setGalleryGarments(items.length ? items : null)
      })
      .catch(() => undefined)
    return () => controller.abort()
  }, [nearViewport])

  const copy = useMemo(
    () =>
      countryCode === "tr"
        ? {
            eyebrow: "NİZAMLAR / DTF ÜRETİM DENEYİMİ",
            title: "Baskının kumaşla buluştuğu an.",
            body: "DTF baskı kabiliyetimizi hareket, doku ve ışıkla keşfedin. Askılığı sürükleyin veya kıyafetler arasında ilerleyin.",
            fallback: "Nizamlar DTF baskılı tekstil koleksiyonu",
          }
        : {
            eyebrow: "NIZAMLAR / DTF PRODUCTION EXPERIENCE",
            title: "Where print meets fabric.",
            body: "Explore our DTF print capability through motion, texture and light. Drag the rack or move between garments.",
            fallback: "Nizamlar DTF printed textile collection",
          },
    [countryCode],
  )

  return (
    <section
      ref={sectionRef}
      data-testid="home-dimaac-rack"
      data-gallery-source={galleryGarments ? "dynamic" : "fallback"}
      aria-label={copy.title}
      className="relative w-full overflow-hidden bg-[#222325] text-[#F3EFE7]"
    >
      <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-3 px-5 pb-2 pt-10 sm:pointer-events-none sm:absolute sm:inset-x-0 sm:top-0 sm:px-8 sm:pb-0 sm:pt-14">
        <p className="text-[10px] font-bold tracking-[0.28em] text-[#C4A774] sm:text-xs">
          {copy.eyebrow}
        </p>
        <h2 className="max-w-3xl text-3xl font-semibold tracking-tight sm:text-5xl">
          {copy.title}
        </h2>
        <p className="max-w-xl text-sm leading-relaxed text-[#F3EFE7]/70 sm:text-base">
          {copy.body}
        </p>
      </div>

      <div className="relative h-[440px] w-full sm:h-[680px] lg:h-[760px]">
        {webglAvailable === false ? (
          <div
            data-testid="home-dimaac-static-fallback"
            className="absolute inset-0"
          >
            <Image
              src="/products/nizamlar-tshirt-collection.webp"
              alt={copy.fallback}
              fill
              sizes="100vw"
              className="object-cover object-center opacity-70"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#222325]/45 via-transparent to-[#222325]" />
          </div>
        ) : nearViewport && webglAvailable ? (
          <ClothesRack
            key={(galleryGarments || garments).map((item) => `${item.name}:${item.image || "decorative"}`).join("|")}
            items={galleryGarments || garments}
            theme="dark"
            restAngle={52}
            gap={10}
            activeScale={1.08}
            size={0.42}
            breeze={0.2}
            flow={1}
            rail="brass"
            hanger="wood"
            showCaption={false}
            showSelectionAction={false}
            detail={false}
            className="h-full w-full"
          />
        ) : (
          <div
            data-testid="home-dimaac-loading"
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgba(178,148,96,0.22),transparent_48%)]"
          />
        )}
      </div>

      <p className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F3EFE7]/50">
        {countryCode === "tr" ? "Sürükle · Dokun · Keşfet" : "Drag · Touch · Explore"}
      </p>
    </section>
  )
}
