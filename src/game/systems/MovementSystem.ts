import { SIM } from '../config/constants'
import { PITCH } from '../models/pitch'
import type { PlayerDefinition, PlayerState, Point } from '../models/types'

export function maxSpeedFor(player: PlayerDefinition): number {
  const base = player.position === 'GK' ? SIM.goalkeeperMaxSpeed : SIM.playerMaxSpeed
  const paceFactor = 1 + SIM.paceSpeedSpread * ((player.attributes.pace - 50) / 50)
  return base * paceFactor
}

function turnToward(current: number, desired: number, maxDelta: number): number {
  let diff = desired - current
  diff = Math.atan2(Math.sin(diff), Math.cos(diff))
  return current + Math.max(-maxDelta, Math.min(maxDelta, diff))
}

/** Steers one player toward a target with acceleration, speed and turn limits; keeps them on the pitch. */
export function movePlayer(
  state: PlayerState,
  definition: PlayerDefinition,
  target: Point,
  separation: Point,
  dt: number,
  speedScale = 1,
): void {
  const dx = target.x - state.x
  const dy = target.y - state.y
  const distance = Math.hypot(dx, dy)
  const maxSpeed = maxSpeedFor(definition) * speedScale
  const desiredSpeed = maxSpeed * Math.min(1, distance / SIM.arriveRadius)

  let desiredVx = distance > 0.001 ? (dx / distance) * desiredSpeed : 0
  let desiredVy = distance > 0.001 ? (dy / distance) * desiredSpeed : 0
  desiredVx += separation.x
  desiredVy += separation.y

  const dvx = desiredVx - state.vx
  const dvy = desiredVy - state.vy
  const dvLength = Math.hypot(dvx, dvy)
  const maxDv = SIM.playerAcceleration * dt
  const scale = dvLength > maxDv ? maxDv / dvLength : 1
  state.vx += dvx * scale
  state.vy += dvy * scale

  const speed = Math.hypot(state.vx, state.vy)
  if (speed > maxSpeed) {
    state.vx = (state.vx / speed) * maxSpeed
    state.vy = (state.vy / speed) * maxSpeed
  }

  if (speed > 5) {
    state.facing = turnToward(state.facing, Math.atan2(state.vy, state.vx), SIM.playerTurnRate * dt)
  }

  const { x, y, width, height } = PITCH.boundary
  state.x = Math.min(x + width, Math.max(x, state.x + state.vx * dt))
  state.y = Math.min(y + height, Math.max(y, state.y + state.vy * dt))
}

/** Pushes a player away from nearby others to reduce overlap. */
export function separationFor(self: PlayerState, others: readonly PlayerState[]): Point {
  let sx = 0
  let sy = 0
  for (const other of others) {
    if (other === self) continue
    const dx = self.x - other.x
    const dy = self.y - other.y
    const distance = Math.hypot(dx, dy)
    if (distance > 0 && distance < SIM.separationRadius) {
      const push = (1 - distance / SIM.separationRadius) * SIM.separationStrength
      sx += (dx / distance) * push
      sy += (dy / distance) * push
    }
  }
  return { x: sx, y: sy }
}
