import { layoutLabels, type Dot, type LabelRequest } from './labelLayout'
import { worldToScreen, type ViewTransform } from './Camera'
import type { RenderPlayer } from './renderSnapshot'

export const PLAYER_RADIUS = 9
const LABEL_FONT = '600 12px system-ui, -apple-system, "Segoe UI", sans-serif'
const LABEL_HEIGHT = 14
/** Only the players closest to the ball are named. */
export const MAX_LABELS = 10

/** Draws player dots in logical coordinates (view transform already applied). */
export function drawPlayerDots(ctx: CanvasRenderingContext2D, players: RenderPlayer[]) {
  for (const player of players) {
    ctx.beginPath()
    ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2)
    ctx.fillStyle = player.fillColor
    ctx.fill()
    ctx.lineWidth = player.isGoalkeeper ? 2.5 : 2
    ctx.strokeStyle = player.strokeColor
    ctx.stroke()
  }
}

/**
 * Draws names in screen space so text stays a constant, readable size at any pitch scale.
 * `nearestToBall` gets the highest priority and is always labelled; other labels are placed by
 * proximity to the ball and hidden when they would collide (see layoutLabels).
 */
export function drawPlayerLabels(
  ctx: CanvasRenderingContext2D,
  players: RenderPlayer[],
  transform: ViewTransform,
  ball: { x: number; y: number },
) {
  ctx.font = LABEL_FONT
  ctx.textBaseline = 'top'

  const dotRadius = PLAYER_RADIUS * transform.scale
  const dots: Dot[] = []
  const requests: LabelRequest[] = []
  let nearestId: string | undefined
  let nearestDistance = Infinity

  for (const player of players) {
    const anchor = worldToScreen(transform, player.x, player.y)
    dots.push({ x: anchor.x, y: anchor.y, radius: dotRadius })
    const distance = Math.hypot(player.x - ball.x, player.y - ball.y)
    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestId = player.id
    }
    requests.push({
      id: player.id,
      anchorX: anchor.x,
      anchorY: anchor.y,
      width: ctx.measureText(player.name).width,
      height: LABEL_HEIGHT,
      priority: -distance,
    })
  }
  // The nearest player is only known once every player has been measured.
  // Cap the label count so a zoomed-out view never becomes a wall of names.
  requests.sort((a, b) => b.priority - a.priority)
  requests.length = Math.min(requests.length, MAX_LABELS)
  for (const request of requests) request.required = request.id === nearestId

  const placed = layoutLabels(requests, dots, dotRadius)
  const byId = new Map(players.map((player) => [player.id, player]))

  ctx.lineJoin = 'round'
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)'
  ctx.fillStyle = '#ffffff'
  for (const label of placed) {
    const player = byId.get(label.id)
    if (!player) continue
    ctx.strokeText(player.name, label.x, label.y)
    ctx.fillText(player.name, label.x, label.y)
  }
}
