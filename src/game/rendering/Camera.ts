import { PITCH } from '../models/pitch'

/** Extra logical space around the pitch so goals and touchline lines are not clipped. */
export const VIEW_PADDING = 40

export interface ViewTransform {
  /** Logical units -> CSS pixels */
  scale: number
  /** CSS pixel position of logical (0, 0) */
  offsetX: number
  offsetY: number
}

/** Fits the whole pitch inside the viewport, preserving aspect ratio and centring it. */
export function fitPitchToViewport(
  viewportWidth: number,
  viewportHeight: number,
  padding = VIEW_PADDING,
): ViewTransform {
  const scale = Math.max(
    0,
    Math.min(
      viewportWidth / (PITCH.length + padding * 2),
      viewportHeight / (PITCH.width + padding * 2),
    ),
  )
  return {
    scale,
    offsetX: (viewportWidth - PITCH.length * scale) / 2,
    offsetY: (viewportHeight - PITCH.width * scale) / 2,
  }
}

export function worldToScreen(
  transform: ViewTransform,
  x: number,
  y: number,
): { x: number; y: number } {
  return { x: transform.offsetX + x * transform.scale, y: transform.offsetY + y * transform.scale }
}
