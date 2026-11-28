import { PITCH } from '../models/pitch'
import { fitPitchToViewport, VIEW_PADDING, type ViewTransform } from './Camera'

export const FOLLOW_CAMERA = {
  /** Zoom relative to the whole-pitch view; 1 shows the full pitch. */
  minZoom: 1,
  maxZoom: 2.4,
  /** Players within this distance of the ball (logical units) count toward crowding. */
  crowdRadius: 140,
  /** Players inside the radius at which zoom starts rising, and at which it reaches maxZoom. */
  crowdStart: 2,
  crowdFull: 7,
  /** Seconds of ball velocity the camera looks ahead. */
  lookAheadSeconds: 0.35,
  maxLookAhead: 90,
  /** Larger values catch up faster; the approach is exponential so it never overshoots. */
  followRate: 3,
  zoomRate: 1.2,
} as const

interface Point {
  x: number
  y: number
}

/** Target zoom: rises with the number of players crowding the ball, bounded by min/max zoom. */
export function zoomForCrowding(playersNearBall: number): number {
  const { minZoom, maxZoom, crowdStart, crowdFull } = FOLLOW_CAMERA
  const t = Math.min(1, Math.max(0, (playersNearBall - crowdStart) / (crowdFull - crowdStart)))
  return minZoom + t * (maxZoom - minZoom)
}

/** Keeps the view inside the pitch plus padding; centres the pitch on an axis that fits entirely. */
export function clampCentre(centre: number, halfView: number, length: number): number {
  const lo = -VIEW_PADDING + halfView
  const hi = length + VIEW_PADDING - halfView
  return lo >= hi ? length / 2 : Math.min(hi, Math.max(lo, centre))
}

/**
 * Smooth top-down camera: follows the ball with a little look-ahead, zooms in when players
 * crowd the ball and zooms back out as play spreads. It never rotates.
 */
export class FollowCamera {
  private centre: Point = { x: PITCH.length / 2, y: PITCH.width / 2 }
  private zoom: number = FOLLOW_CAMERA.minZoom
  /** When false the camera eases back to the whole-pitch view and stays there. */
  zoomEnabled = true

  get currentZoom(): number {
    return this.zoom
  }

  update(
    dt: number,
    viewportWidth: number,
    viewportHeight: number,
    ball: { x: number; y: number; vx?: number; vy?: number },
    players: readonly Point[],
  ): ViewTransform {
    const cfg = FOLLOW_CAMERA
    const near = players.filter(
      (p) => Math.hypot(p.x - ball.x, p.y - ball.y) <= cfg.crowdRadius,
    ).length

    const lookX = clampMagnitude((ball.vx ?? 0) * cfg.lookAheadSeconds, cfg.maxLookAhead)
    const lookY = clampMagnitude((ball.vy ?? 0) * cfg.lookAheadSeconds, cfg.maxLookAhead)
    const follow = 1 - Math.exp(-cfg.followRate * dt)
    const zoomBlend = 1 - Math.exp(-cfg.zoomRate * dt)

    this.centre.x += (ball.x + lookX - this.centre.x) * follow
    this.centre.y += (ball.y + lookY - this.centre.y) * follow
    this.zoom += ((this.zoomEnabled ? zoomForCrowding(near) : cfg.minZoom) - this.zoom) * zoomBlend

    const fit = fitPitchToViewport(viewportWidth, viewportHeight)
    if (fit.scale <= 0) return fit
    const scale = fit.scale * this.zoom
    const cx = clampCentre(this.centre.x, viewportWidth / (2 * scale), PITCH.length)
    const cy = clampCentre(this.centre.y, viewportHeight / (2 * scale), PITCH.width)
    return {
      scale,
      offsetX: viewportWidth / 2 - cx * scale,
      offsetY: viewportHeight / 2 - cy * scale,
    }
  }
}

function clampMagnitude(value: number, max: number): number {
  return Math.min(max, Math.max(-max, value))
}
