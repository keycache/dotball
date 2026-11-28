export const BALL_RADIUS = 6

/** Draws a round white ball with a dark outline and centre patch, in logical coordinates. */
export function drawBall(ctx: CanvasRenderingContext2D, ball: { x: number; y: number }) {
  ctx.beginPath()
  ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.lineWidth = 1.6
  ctx.strokeStyle = '#111827'
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(ball.x, ball.y, BALL_RADIUS * 0.38, 0, Math.PI * 2)
  ctx.fillStyle = '#111827'
  ctx.fill()
}
