import { PITCH, type Rect } from '../models/pitch'

const GRASS_LIGHT = '#2f8f46'
const GRASS_DARK = '#2a8340'
const LINE_COLOR = 'rgba(255, 255, 255, 0.92)'
const LINE_WIDTH = 2.2
const STRIPE_COUNT = 14

function strokeRect(ctx: CanvasRenderingContext2D, rect: Rect) {
  ctx.strokeRect(rect.x, rect.y, rect.width, rect.height)
}

function drawStripes(ctx: CanvasRenderingContext2D) {
  const { boundary } = PITCH
  const stripeWidth = boundary.width / STRIPE_COUNT
  for (let i = 0; i < STRIPE_COUNT; i++) {
    ctx.fillStyle = i % 2 === 0 ? GRASS_LIGHT : GRASS_DARK
    ctx.fillRect(boundary.x + i * stripeWidth, boundary.y, stripeWidth, boundary.height)
  }
}

function drawGoal(ctx: CanvasRenderingContext2D, rect: Rect) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)'
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height)
  ctx.strokeStyle = LINE_COLOR
  ctx.lineWidth = LINE_WIDTH
  strokeRect(ctx, rect)
}

/** Draws the pitch in logical coordinates. The caller applies the view transform. */
export function drawField(ctx: CanvasRenderingContext2D) {
  drawStripes(ctx)

  ctx.strokeStyle = LINE_COLOR
  ctx.lineWidth = LINE_WIDTH
  ctx.lineJoin = 'miter'
  ctx.fillStyle = LINE_COLOR

  strokeRect(ctx, PITCH.boundary)

  ctx.beginPath()
  ctx.moveTo(PITCH.halfwayX, 0)
  ctx.lineTo(PITCH.halfwayX, PITCH.width)
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(PITCH.centreSpot.x, PITCH.centreSpot.y, PITCH.centreCircleRadius, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(PITCH.centreSpot.x, PITCH.centreSpot.y, 3, 0, Math.PI * 2)
  ctx.fill()

  for (const side of ['left', 'right'] as const) {
    strokeRect(ctx, PITCH.penaltyAreas[side])
    strokeRect(ctx, PITCH.goalAreas[side])

    const spot = PITCH.penaltySpots[side]
    ctx.beginPath()
    ctx.arc(spot.x, spot.y, 3, 0, Math.PI * 2)
    ctx.fill()

    const centreAngle = side === 'left' ? 0 : Math.PI
    ctx.beginPath()
    ctx.arc(
      spot.x,
      spot.y,
      PITCH.penaltyArcRadius,
      centreAngle - PITCH.penaltyArcHalfAngle,
      centreAngle + PITCH.penaltyArcHalfAngle,
    )
    ctx.stroke()

    drawGoal(ctx, PITCH.goals[side])
  }

  const corners = [
    { x: 0, y: 0, start: 0 },
    { x: PITCH.length, y: 0, start: Math.PI / 2 },
    { x: PITCH.length, y: PITCH.width, start: Math.PI },
    { x: 0, y: PITCH.width, start: -Math.PI / 2 },
  ]
  for (const corner of corners) {
    ctx.beginPath()
    ctx.arc(corner.x, corner.y, PITCH.cornerArcRadius, corner.start, corner.start + Math.PI / 2)
    ctx.stroke()
  }
}
