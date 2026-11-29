type ResizableItem = {
  xIn: number
  yIn: number
  widthIn: number
  heightIn: number
  rotationDeg: number
}

/** Resize the local bottom-right corner while fixing the rotated top-left in world space. */
export function resizeGangSheetItem(
  original: ResizableItem,
  worldDeltaXIn: number,
  worldDeltaYIn: number,
  lockAspect: boolean,
) {
  const radians = original.rotationDeg * Math.PI / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  const localDx = worldDeltaXIn * cos + worldDeltaYIn * sin
  const localDy = -worldDeltaXIn * sin + worldDeltaYIn * cos
  const minSizeIn = 0.1
  let widthIn = Math.max(minSizeIn, original.widthIn + localDx)
  let heightIn = Math.max(minSizeIn, original.heightIn + localDy)
  if (lockAspect) {
    const scale = Math.max(
      minSizeIn / original.widthIn,
      minSizeIn / original.heightIn,
      1 + (localDx * original.widthIn + localDy * original.heightIn) /
        (original.widthIn ** 2 + original.heightIn ** 2),
    )
    widthIn = original.widthIn * scale
    heightIn = original.heightIn * scale
  }
  const halfWidthChange = (widthIn - original.widthIn) / 2
  const halfHeightChange = (heightIn - original.heightIn) / 2
  return {
    xIn: original.xIn + cos * halfWidthChange - sin * halfHeightChange - halfWidthChange,
    yIn: original.yIn + sin * halfWidthChange + cos * halfHeightChange - halfHeightChange,
    widthIn,
    heightIn,
  }
}
