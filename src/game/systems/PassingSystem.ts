import { PASSING } from '../config/constants'
import type { Random } from '../engine/random'
import { FIELD_LENGTH } from '../models/types'
import type { BallState, PlayerDefinition, PlayerState, Point } from '../models/types'
import { passAccuracy, powerSpeedFactor } from './probabilities'

export function distanceToSegment(p: Point, a: Point, b: Point): number {
  const abx = b.x - a.x
  const aby = b.y - a.y
  const lengthSq = abx * abx + aby * aby
  const t =
    lengthSq === 0
      ? 0
      : Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lengthSq))
  return Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t))
}

export function closestPointOnSegment(p: Point, a: Point, b: Point): Point {
  const abx = b.x - a.x
  const aby = b.y - a.y
  const lengthSq = abx * abx + aby * aby
  const t =
    lengthSq === 0
      ? 0
      : Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lengthSq))
  return { x: a.x + abx * t, y: a.y + aby * t }
}

export function pressureCount(player: PlayerState, players: readonly PlayerState[]): number {
  return players.filter(
    (o) =>
      o.teamId !== player.teamId &&
      Math.hypot(o.x - player.x, o.y - player.y) <= PASSING.pressureRadius,
  ).length
}

export interface PassOption {
  player: PlayerState
  score: number
}

/**
 * Scores eligible teammates by forward progress, open space, distance and lane risk.
 * `attackDirection` is +1 when the team attacks toward increasing x, otherwise -1.
 */
export function choosePassTarget(
  passer: PlayerState,
  players: readonly PlayerState[],
  definitions: ReadonlyMap<string, PlayerDefinition>,
  attackDirection: 1 | -1,
): PassOption | undefined {
  const opponents = players.filter((p) => p.teamId !== passer.teamId)
  let best: PassOption | undefined

  for (const mate of players) {
    if (mate.teamId !== passer.teamId || mate.playerId === passer.playerId) continue
    if (definitions.get(mate.playerId)!.position === 'GK') continue
    const distance = Math.hypot(mate.x - passer.x, mate.y - passer.y)
    if (distance < PASSING.minDistance || distance > PASSING.maxDistance) continue

    const forward = ((mate.x - passer.x) * attackDirection) / PASSING.maxDistance
    const space = Math.min(
      1,
      Math.min(...opponents.map((o) => Math.hypot(o.x - mate.x, o.y - mate.y))) / 100,
    )
    const laneRisk = opponents.some(
      (o) =>
        Math.hypot(o.x - passer.x, o.y - passer.y) > PASSING.laneIgnoreNearPasser &&
        distanceToSegment(o, passer, mate) < PASSING.laneRadius,
    )
      ? 0.35
      : 0
    const score = 0.5 * forward + 0.4 * space - 0.3 * (distance / PASSING.maxDistance) - laneRisk
    if (!best || score > best.score) best = { player: mate, score }
  }
  return best && best.score >= PASSING.minScore ? best : undefined
}

/** Decides whether the owner should pass now: after holding a while, or immediately when pressured. */
export function wantsToPass(
  heldSeconds: number,
  pressure: number,
  random: Random,
  decisionsPerSecond: number,
): boolean {
  if (heldSeconds < PASSING.minHoldSeconds && pressure === 0) return false
  const base = pressure > 0 ? 0.6 : PASSING.passChancePerDecision
  return random() < base * (8 / decisionsPerSecond)
}

/** Starts a visible pass: the ball leaves the passer toward the (possibly missed) target spot. */
export function launchPass(
  ball: BallState,
  passer: PlayerState,
  receiver: PlayerState,
  passerRating: number,
  passerPower: number,
  pressure: number,
  random: Random,
): void {
  const speed = PASSING.speed * powerSpeedFactor(passerPower)
  const distance = Math.hypot(receiver.x - passer.x, receiver.y - passer.y)
  const travel = distance / speed
  let tx = receiver.x + receiver.vx * travel * 0.7
  let ty = receiver.y + receiver.vy * travel * 0.7

  if (random() >= passAccuracy(passerRating, distance, pressure)) {
    const [min, max] = PASSING.missDistance
    const angle = random() * Math.PI * 2
    const offset = min + random() * (max - min)
    tx += Math.cos(angle) * offset
    ty += Math.sin(angle) * offset
  }

  const dx = tx - ball.x
  const dy = ty - ball.y
  const length = Math.hypot(dx, dy) || 1
  ball.mode = 'PASSING'
  ball.ownerPlayerId = undefined
  ball.lastTouchPlayerId = passer.playerId
  ball.lastTouchTeamId = passer.teamId
  ball.intendedReceiverId = receiver.playerId
  ball.targetX = Math.min(FIELD_LENGTH, Math.max(0, tx))
  ball.targetY = ty
  ball.vx = (dx / length) * speed
  ball.vy = (dy / length) * speed
  passer.cooldownSeconds = PASSING.passerCooldownSeconds
}
