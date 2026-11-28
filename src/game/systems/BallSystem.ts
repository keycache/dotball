import { SIM } from '../config/constants'
import { PITCH } from '../models/pitch'
import type { BallState, PlayerState } from '../models/types'

export function nearestPlayer(players: readonly PlayerState[], x: number, y: number): PlayerState {
  return players.reduce((best, p) =>
    Math.hypot(p.x - x, p.y - y) < Math.hypot(best.x - x, best.y - y) ? p : best,
  )
}

function inGoalMouth(y: number): boolean {
  return y >= PITCH.goalMouth.yMin && y <= PITCH.goalMouth.yMax
}

/** Gives the ball to the nearest player from either team; they walk to it before carrying it. */
function awardToNearest(ball: BallState, players: readonly PlayerState[]): void {
  const taker = nearestPlayer(players, ball.x, ball.y)
  ball.vx = 0
  ball.vy = 0
  ball.mode = 'CONTROLLED'
  ball.ownerPlayerId = taker.playerId
  ball.intendedReceiverId = undefined
  ball.lastTouchPlayerId = taker.playerId
  ball.lastTouchTeamId = taker.teamId
}

/** Advances ball physics by one fixed step. */
export function stepBall(ball: BallState, players: readonly PlayerState[], dt: number): void {
  if (ball.mode === 'CONTROLLED') {
    const owner = players.find((p) => p.playerId === ball.ownerPlayerId)
    if (owner && Math.hypot(owner.x - ball.x, owner.y - ball.y) <= SIM.ballPickupRadius) {
      ball.x = owner.x + Math.cos(owner.facing) * SIM.ballCarryDistance
      ball.y = owner.y + Math.sin(owner.facing) * SIM.ballCarryDistance
    }
    return
  }
  if (ball.mode === 'GOAL') return

  if (ball.mode === 'PASSING') {
    const tx = ball.targetX ?? ball.x
    const ty = ball.targetY ?? ball.y
    const stepDistance = Math.hypot(ball.vx, ball.vy) * dt
    if (Math.hypot(tx - ball.x, ty - ball.y) <= stepDistance) {
      // The pass has covered its distance and rolls on as a loose ball.
      ball.x = tx
      ball.y = ty
      ball.vx *= 0.3
      ball.vy *= 0.3
      ball.mode = 'LOOSE'
      ball.intendedReceiverId = undefined
    } else {
      ball.x += ball.vx * dt
      ball.y += ball.vy * dt
    }
  } else if (ball.mode === 'SHOT') {
    // Shots keep their speed and travel a straight 2D line; there is no ball height.
    ball.x += ball.vx * dt
    ball.y += ball.vy * dt
  } else {
    ball.x += ball.vx * dt
    ball.y += ball.vy * dt
    const damping = Math.exp(-SIM.ballFriction * dt)
    ball.vx *= damping
    ball.vy *= damping
    if (Math.hypot(ball.vx, ball.vy) < SIM.ballStopSpeed) {
      ball.vx = 0
      ball.vy = 0
    }
  }

  const { x, y, width, height } = PITCH.boundary
  const right = x + width
  const bottom = y + height

  if ((ball.x < x || ball.x > right) && inGoalMouth(ball.y)) {
    // Ball is in the goal mouth: let it settle in the net. Scoring is handled in a later phase.
    const goal = ball.x < x ? PITCH.goals.left : PITCH.goals.right
    ball.x = Math.min(goal.x + goal.width, Math.max(goal.x, ball.x))
    ball.vx = 0
    ball.vy = 0
    ball.mode = 'GOAL'
    return
  }

  if (ball.x < x || ball.x > right || ball.y < y || ball.y > bottom) {
    ball.x = Math.min(right, Math.max(x, ball.x))
    ball.y = Math.min(bottom, Math.max(y, ball.y))
    awardToNearest(ball, players)
  }
}
