import * as THREE from "three"
import { alphaBounds, photoPlacement, type RackPhotoPlacement } from "./photo-layout"
import type { Garment, HangerFinish } from "./garment"

export type RackPhotoSpec = RackPhotoPlacement & { url: string }
type PhotoAsset = { canvas: HTMLCanvasElement; neckY: number }
const assets = new Map<string, Promise<PhotoAsset>>()
const loaded = new Map<string, PhotoAsset>()

export function loadRackPhoto(url: string): Promise<PhotoAsset> {
  const cached = assets.get(url)
  if (cached) return cached
  const task = new Promise<PhotoAsset>((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.onload = () => {
      try {
        const ratio = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight))
        const canvas = document.createElement("canvas")
        canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio))
        canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio))
        const ctx = canvas.getContext("2d", { willReadFrequently: true })
        if (!ctx) throw new Error("Görsel okunamadı.")
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
        const bounds = alphaBounds(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
        const crop = document.createElement("canvas")
        crop.width = bounds.width; crop.height = bounds.height
        const target = crop.getContext("2d")
        if (!target) throw new Error("Görsel okunamadı.")
        target.drawImage(canvas, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, bounds.width, bounds.height)
        const asset = { canvas: crop, neckY: bounds.neckY }
        if (assets.get(url) === task) loaded.set(url, asset)
        resolve(asset)
      } catch (error) { assets.delete(url); reject(error) }
    }
    image.onerror = () => { assets.delete(url); reject(new Error("Askılık görseli yüklenemedi.")) }
    image.src = url
  })
  assets.set(url, task)
  // Keep only a small decoded cache; active garments hold their own canvas/texture references.
  if (assets.size > 16) {
    const oldest = assets.keys().next().value
    if (oldest) { assets.delete(oldest); loaded.delete(oldest) }
  }
  return task
}

type Resources = {
  bar: THREE.BufferGeometry
  block: THREE.BufferGeometry
  hook: THREE.BufferGeometry
  chrome: THREE.MeshStandardMaterial
  environment: THREE.Texture
  looks: Record<HangerFinish, { color: number; metalness: number; roughness: number }>
}

/** A bounded 2.5D photo surface on the original real 3D hanger, never a fabricated garment/back view. */
export function createPhotoGarment(renderer: THREE.WebGLRenderer, photo: RackPhotoSpec, finish: HangerFinish, resources: Resources, fadeable: boolean): Garment {
  const object = new THREE.Group(), turn = new THREE.Group()
  object.add(turn)
  const hangerMaterial = new THREE.MeshPhysicalMaterial({ ...resources.looks[finish], clearcoat: .6, clearcoatRoughness: .2, envMap: resources.environment })
  turn.add(new THREE.Mesh(resources.bar, hangerMaterial), new THREE.Mesh(resources.block, hangerMaterial))
  const hookMaterial = resources.chrome.clone()
  const hook = new THREE.Mesh(resources.hook, hookMaterial)
  object.add(hook)
  const cloth = new THREE.Group()
  turn.add(cloth)
  let geometry: THREE.PlaneGeometry | undefined
  let baseline: Float32Array | undefined
  let texture: THREE.CanvasTexture | undefined
  let disposed = false
  const imageMaterial = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .025, side: THREE.FrontSide })
  const shadowMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .18, alphaTest: .025, depthWrite: false, side: THREE.FrontSide })
  const materials: THREE.Material[] = [hangerMaterial, hookMaterial, imageMaterial, shadowMaterial]
  let top = -.132, height = .76
  const garment: Garment = {
    object, turn, hook, width: .65, bodyWidth: .43, depth: .025, height: .9,
    setHanger(next) { const look = resources.looks[next]; hangerMaterial.color.setHex(look.color); hangerMaterial.metalness = look.metalness; hangerMaterial.roughness = look.roughness },
    setCloth(motion) {
      // The photo has only a front. Keep the swivel inside a truthful front-facing viewing cone.
      turn.rotation.y = THREE.MathUtils.clamp(turn.rotation.y, -1.12, 1.12)
      if (!geometry || !baseline) return
      const positions = geometry.attributes.position
      for (let i = 0; i < positions.count; i++) {
        const x = baseline[i * 3], y = baseline[i * 3 + 1], z = baseline[i * 3 + 2]
        const row = Math.min(motion.sway.length - 1, Math.max(0, Math.round((top - y) / height * (motion.sway.length - 1))))
        const sway = motion.sway[row] || 0
        const twist = (motion.twist[row] || 0) * .12
        positions.setXYZ(i, x + sway * Math.cos(turn.rotation.y), y, z - sway * Math.sin(turn.rotation.y) + x * twist)
      }
      positions.needsUpdate = true
    },
    setPass(pass, opacity = 1) {
      if (!fadeable) return
      for (const material of materials) { material.colorWrite = pass !== "depth"; material.depthWrite = pass !== "fade" && material !== shadowMaterial; material.opacity = (material === shadowMaterial ? .18 : 1) * (pass === "fade" ? opacity : 1) }
    },
    dispose() { disposed = true; geometry?.dispose(); texture?.dispose(); materials.forEach((material) => material.dispose()) },
  }
  const apply = (asset: PhotoAsset) => {
    if (disposed) return
    const placement = photoPlacement(asset.canvas.width, asset.canvas.height, asset.neckY, photo)
    top = placement.top; height = placement.height
    garment.width = placement.width + Math.abs(placement.x) * 2
    garment.bodyWidth = Math.min(garment.width, .48 * photo.scale)
    garment.height = Math.max(.2, height - top)
    geometry = new THREE.PlaneGeometry(placement.width, height, 20, 24)
    geometry.translate(placement.x, top - height / 2, .013)
    const positions = geometry.attributes.position
    for (let i = 0; i < positions.count; i++) {
      // A few millimeters of curvature catches the perspective without pretending to reconstruct cloth.
      positions.setZ(i, .013 + .006 * Math.cos((positions.getX(i) - placement.x) / placement.width * Math.PI))
    }
    baseline = new Float32Array(positions.array)
    texture = new THREE.CanvasTexture(asset.canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
    imageMaterial.map = texture; imageMaterial.needsUpdate = true
    shadowMaterial.map = texture; shadowMaterial.needsUpdate = true
    const shadow = new THREE.Mesh(geometry, shadowMaterial)
    shadow.position.set(.006, -.009, -.018)
    cloth.add(shadow, new THREE.Mesh(geometry, imageMaterial))
    renderer.domElement.dispatchEvent(new Event("rack-photo-ready"))
  }
  if (fadeable) { hangerMaterial.transparent = true; hookMaterial.transparent = true }
  const cached = loaded.get(photo.url)
  if (cached) apply(cached)
  else void loadRackPhoto(photo.url).then(apply).catch(() => {
    if (!disposed) renderer.domElement.dispatchEvent(new Event("rack-photo-error"))
  })
  return garment
}
