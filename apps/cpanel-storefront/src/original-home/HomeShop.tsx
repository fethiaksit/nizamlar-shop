"use client"

import { useEffect, useRef, useState } from "react"
import styles from "./home-shop.module.css"

type ShopProduct = { id: string; handle: string; title: string; featuredImage?: {url: string; altText?: string}; variants?: {nodes?: Array<{image?: {url: string}}>}}
export type HomeShopProps = { products: ShopProduct[]; error?: string }

function ProductCard({ product }: { product: ShopProduct }) {
  const [failedImage, setFailedImage] = useState("")
  const source = product.featuredImage?.url || product.variants?.nodes?.find(v => v.image)?.image?.url || ""
  return <li className={styles.card} data-product-id={product.id}>
    <a href={`#product-${encodeURIComponent(product.handle)}`} className={styles.product} aria-label={`${product.title} ürününü incele`} draggable={false}>
      <div className={styles.media}>
        {source && failedImage !== source ? <img src={source} alt={product.featuredImage?.altText || product.title || "Ürün"} loading="lazy" draggable={false} onError={() => setFailedImage(source)} className={styles.image} /> : <span className={styles.placeholder}>Ürün görseli bulunmuyor</span>}
      </div>
      <span className={styles.title}>{product.title}</span>
    </a>
  </li>
}

export default function HomeShop({ products, error }: HomeShopProps) {
  const railRef = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: true })
  const suppressClick = useRef(false)
  const stopMotion = useRef<() => void>(() => {})
  useEffect(() => {
    const rail = railRef.current
    if (!rail) return
    let drag: { id: number; x: number; y: number; left: number; lastX: number; lastTime: number; velocity: number; moved: boolean } | undefined
    let frame = 0
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setEdges({ start: rail.scrollLeft <= 2, end: rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2 })
    const stop = () => {
      cancelAnimationFrame(frame)
      rail.scrollTo({ left: rail.scrollLeft, behavior: "instant" })
      rail.removeAttribute("data-dragging")
    }
    stopMotion.current = stop
    const down = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return
      stop()
      suppressClick.current = false
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rail.scrollLeft, lastX: event.clientX, lastTime: performance.now(), velocity: 0, moved: false }
    }
    const move = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return
      const delta = event.clientX - drag.x
      if (!drag.moved) {
        if (Math.abs(delta) < 7 || Math.abs(delta) < Math.abs(event.clientY - drag.y)) return
        drag.moved = true
        suppressClick.current = true
        rail.setPointerCapture(event.pointerId)
        rail.setAttribute("data-dragging", "true")
      }
      event.preventDefault()
      const now = performance.now()
      drag.velocity = (drag.lastX - event.clientX) / Math.max(now - drag.lastTime, 1)
      drag.lastX = event.clientX
      drag.lastTime = now
      rail.scrollLeft = drag.left - delta
    }
    const up = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return
      const released = drag
      drag = undefined
      if (rail.hasPointerCapture(event.pointerId)) rail.releasePointerCapture(event.pointerId)
      if (!released.moved) return
      let velocity = performance.now() - released.lastTime < 100 ? Math.max(-2.5, Math.min(2.5, released.velocity)) : 0
      if (reduced.matches || event.type === "pointercancel") { stop(); return }
      let previous = performance.now()
      const coast = (now: number) => {
        if (reduced.matches) { stop(); return }
        const elapsed = Math.min(now - previous, 32)
        previous = now
        const before = rail.scrollLeft
        rail.scrollLeft += velocity * elapsed
        velocity *= Math.pow(.92, elapsed / 16)
        if (Math.abs(velocity) > .03 && Math.abs(rail.scrollLeft - before) > .1) frame = requestAnimationFrame(coast)
        else stop()
      }
      frame = requestAnimationFrame(coast)
    }
    const touch = () => { stop(); suppressClick.current = false }
    rail.addEventListener("scroll", update, { passive: true })
    rail.addEventListener("pointerdown", down)
    rail.addEventListener("pointermove", move)
    rail.addEventListener("pointerup", up)
    rail.addEventListener("pointercancel", up)
    rail.addEventListener("touchstart", touch, { passive: true })
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : undefined
    observer?.observe(rail)
    window.addEventListener("resize", update)
    update()
    return () => {
      stop()
      observer?.disconnect()
      window.removeEventListener("resize", update)
      rail.removeEventListener("scroll", update)
      rail.removeEventListener("pointerdown", down)
      rail.removeEventListener("pointermove", move)
      rail.removeEventListener("pointerup", up)
      rail.removeEventListener("pointercancel", up)
      rail.removeEventListener("touchstart", touch)
    }
  }, [products.length, error])
  const slide = (direction: number) => {
    const rail = railRef.current
    if (!rail) return
    stopMotion.current()
    const card = rail.firstElementChild
    const step = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(rail).columnGap || "0") : rail.clientWidth
    rail.scrollBy({ left: direction * step, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })
  }
  const visible = products.filter(product => product.handle)
  return <section className={styles.section} aria-labelledby="home-shop-title" data-testid="home-shop">
    <div className={styles.inner}>
      <div className={styles.headingRow}>
        <div><p className={styles.eyebrow}>NİZAMLAR / MAĞAZA</p><h2 id="home-shop-title" className={styles.heading}>Koleksiyonumuzu Keşfedin.</h2><p className={styles.description}>Özenle seçilmiş tekstil ürünlerini keşfedin, tarzınıza uygun ürünleri kolayca sipariş edin.</p></div>
        <a href="#collection" className={styles.all}>Tüm Ürünleri Gör <span aria-hidden="true">→</span></a>
      </div>
      {error ? <p className={styles.empty} role="status">Ürünler şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin.</p> : visible.length ? <>
        <div className={styles.controls} aria-label="Ürün kaydırma kontrolleri">
          <button type="button" aria-label="Önceki ürünler" aria-controls="home-shop-slider" disabled={edges.start} onClick={() => slide(-1)}>←</button>
          <button type="button" aria-label="Sonraki ürünler" aria-controls="home-shop-slider" disabled={edges.end} onClick={() => slide(1)}>→</button>
        </div>
        <ul ref={railRef} id="home-shop-slider" className={styles.slider} aria-label="Mağaza ürünleri" tabIndex={0}
          onDragStart={event => event.preventDefault()}
          onClickCapture={event => { if (suppressClick.current && event.detail !== 0) { event.preventDefault(); event.stopPropagation() } }}
          onKeyDown={event => { if (event.target === event.currentTarget && ["ArrowLeft", "ArrowRight"].includes(event.key)) { event.preventDefault(); slide(event.key === "ArrowLeft" ? -1 : 1) } }}>
          {visible.map(product => <ProductCard key={product.id} product={product} />)}
        </ul>
      </> : <p className={styles.empty} role="status">Bu koleksiyonda henüz ürün bulunmuyor.</p>}
    </div>
  </section>
}
