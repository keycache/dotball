import { fitPitchToViewport } from './Camera'
import { drawBall } from './BallRenderer'
import { drawField } from './FieldRenderer'
import { drawPlayerDots, drawPlayerLabels } from './PlayerRenderer'
import type { RenderSnapshot } from './renderSnapshot'

export interface Viewport {
  /** CSS pixels */
  width: number
  height: number
  devicePixelRatio: number
}

const BACKGROUND = '#14532d'

/** Draws one full frame. Logical coordinates are scaled to the viewport and the device pixel ratio. */
export function renderFrame(
  ctx: CanvasRenderingContext2D,
  viewport: Viewport,
  snapshot: RenderSnapshot,
) {
  const { width, height, devicePixelRatio } = viewport
  const transform = fitPitchToViewport(width, height)

  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
  ctx.fillStyle = BACKGROUND
  ctx.fillRect(0, 0, width, height)

  ctx.save()
  ctx.translate(transform.offsetX, transform.offsetY)
  ctx.scale(transform.scale, transform.scale)
  drawField(ctx)
  drawPlayerDots(ctx, snapshot.players)
  drawBall(ctx, snapshot.ball)
  ctx.restore()

  drawPlayerLabels(ctx, snapshot.players, transform, snapshot.ball)
}
