export type RackPhotoPlacement = { scale: number; offsetX: number; offsetY: number }

/** Ignore transparent canvas margins, then locate the center neckline rather than a sleeve tip. */
export function alphaBounds(pixels: Uint8ClampedArray, width: number, height: number) {
  let left = width, right = -1, top = height, bottom = -1
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (pixels[(y * width + x) * 4 + 3] > 24) {
      left = Math.min(left, x); right = Math.max(right, x)
      top = Math.min(top, y); bottom = Math.max(bottom, y)
    }
  }
  if (right < left || bottom < top) throw new Error("Görsel tamamen şeffaf.")
  const w = right - left + 1, h = bottom - top + 1
  let neck = top
  const center = Math.floor((left + right) / 2)
  for (let y = top; y <= bottom; y++) {
    if (pixels[(y * width + center) * 4 + 3] > 24) { neck = y; break }
  }
  // An open zip/hood can leave the center transparent for most of the garment; do not anchor at the hem.
  return { x: left, y: top, width: w, height: h, neckY: Math.min(.16, (neck - top) / h) }
}

export function photoPlacement(width: number, height: number, neckY: number, placement: RackPhotoPlacement) {
  const aspect = width / height
  const h = Math.min(.76, 1.12 / aspect) * placement.scale
  return { width: h * aspect, height: h, top: -.132 + neckY * h - placement.offsetY, x: placement.offsetX }
}
