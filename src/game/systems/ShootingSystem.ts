import { SHOOTING } from '../config/constants'
import type { Random } from '../engine/random'
import { PITCH } from '../models/pitch'
import { FIELD_LENGTH, FIELD_WIDTH } from '../models/types'
import type { BallState, PlayerState } from '../models/types'
import type { PitchSide } from '../entities/Team'
import { aimSigma, powerSpeedFactor, saveChance } from './probabilities'
import { closestPointOnSegment } from './PassingSystem'

/** x coordinate of the goal line a team attacks. */
export function attackedGoalLineX(defendingSide: PitchSide): number {
  return defendingSide === 'LEFT' ? FIELD_LENGTH : 0
}

/** Higher is better; negative when out of range. Combines distance, angle and pressure. */
export function shotScore(shooter: PlayerState, goalLineX: number, pressure: number): number {
  const centreY = FIELD_WIDTH / 2
  const depth = Math.abs(goalLineX - shooter.x)
  const distance = Math.hypot(depth, centreY - shooter.y)
  if (distance > SHOOTING.maxRange) return -1
  const lateralRatio = Math.abs(shooter.y - centreY) / Math.max(depth, 1)
  const angleFactor = 1 - Math.min(1, lateralRatio / 2)
  return (1 - distance / SHOOTING.maxRange) * 0.8 + 0.3 * angleFactor - 0.15 * pressure
}

export interface ShotResult {
  onTarget: boolean
  /** y where the shot path meets the goal line. */
  crossingY: number
}

/** Launches a visible straight-line shot toward a point in (or near) the goal mouth. */
export function launchShot(
  ball: BallState,
  shooter: PlayerState,
  shooterRating: number,
  shooterPower: number,
  goalLineX: number,
  pressure: number,
  random: Random,
): ShotResult {
  const { yMin, yMax } = PITCH.goalMouth
  const centreY = (yMin + yMax) / 2
  const halfMouth = (yMax - yMin) / 2
  const distance = Math.hypot(goalLineX - ball.x, centreY - ball.y)

  const intended = centreY + (random() * 2 - 1) * halfMouth * 0.75
  // Sum of uniforms approximates a normal distribution.
  const noise = (random() + random() + random() - 1.5) * 2
  const crossingY = intended + noise * aimSigma(shooterRating, distance, pressure)

  const dx = goalLineX - ball.x
  const dy = crossingY - ball.y
  const length = Math.hypot(dx, dy) || 1
  ball.mode = 'SHOT'
  ball.ownerPlayerId = undefined
  ball.intendedReceiverId = undefined
  ball.lastTouchPlayerId = shooter.playerId
  ball.lastTouchTeamId = shooter.teamId
  ball.targetX = goalLineX
  ball.targetY = crossingY
  const speed = SHOOTING.speed * powerSpeedFactor(shooterPower)
  ball.vx = (dx / length) * speed
  ball.vy = (dy / length) * speed
  shooter.cooldownSeconds = SHOOTING.shooterCooldownSeconds

  return { onTarget: crossingY >= yMin && crossingY <= yMax, crossingY }
}

/**
 * Goalkeeper save attempt: made once when the ball first comes within reach.
 * Returns true if the keeper stops the shot.
 */
export function attemptSave(
  ball: BallState,
  keeper: PlayerState,
  keeperRating: number,
  random: Random,
): boolean {
  const target = { x: ball.targetX ?? ball.x, y: ball.targetY ?? ball.y }
  const nearest = closestPointOnSegment(keeper, ball, target)
  const pathDistance = Math.hypot(keeper.x - nearest.x, keeper.y - nearest.y)
  return random() < saveChance(keeperRating, pathDistance, SHOOTING.saveReach)
}
