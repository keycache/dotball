export interface LabelRequest {
  id: string
  /** Dot centre, in screen pixels */
  anchorX: number
  anchorY: number
  /** Label box size, in screen pixels */
  width: number
  height: number
  /** Higher priority labels are placed first */
  priority: number
  /** Required labels are always drawn, even if every position collides */
  required?: boolean
}

export interface Dot {
  x: number
  y: number
  radius: number
}

export interface PlacedLabel {
  id: string
  /** Top-left corner, in screen pixels */
  x: number
  y: number
}

interface Box {
  x: number
  y: number
  width: number
  height: number
}

const LABEL_GAP = 2

function boxesOverlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

function boxHitsDot(box: Box, dot: Dot): boolean {
  const nearestX = Math.max(box.x, Math.min(dot.x, box.x + box.width))
  const nearestY = Math.max(box.y, Math.min(dot.y, box.y + box.height))
  return (nearestX - dot.x) ** 2 + (nearestY - dot.y) ** 2 < dot.radius ** 2
}

/**
 * Overlap strategy: labels are placed greedily by priority. Each label tries a few offsets
 * around its dot (above, below, right, left). A position is rejected if it overlaps an
 * already placed label or any dot. If no position is free the label is hidden, unless it is
 * required (then the first candidate is used). Text is never shrunk.
 */
export function layoutLabels(
  requests: LabelRequest[],
  dots: Dot[],
  dotRadius: number,
): PlacedLabel[] {
  const placedBoxes: Box[] = []
  const result: PlacedLabel[] = []
  const ordered = [...requests].sort((a, b) => b.priority - a.priority)

  for (const request of ordered) {
    const { anchorX, anchorY, width, height } = request
    const distance = dotRadius + LABEL_GAP
    const candidates: Box[] = [
      { x: anchorX - width / 2, y: anchorY - distance - height, width, height },
      { x: anchorX - width / 2, y: anchorY + distance, width, height },
      { x: anchorX + distance, y: anchorY - height / 2, width, height },
      { x: anchorX - distance - width, y: anchorY - height / 2, width, height },
    ]

    const free = candidates.find(
      (box) =>
        !placedBoxes.some((placed) => boxesOverlap(box, placed)) &&
        !dots.some((dot) => boxHitsDot(box, dot)),
    )
    const chosen = free ?? (request.required ? candidates[0] : undefined)
    if (!chosen) continue

    placedBoxes.push(chosen)
    result.push({ id: request.id, x: chosen.x, y: chosen.y })
  }

  return result
}
