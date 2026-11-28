import { PASSING, POSSESSION, SIM } from '../config/constants'
import type { Random } from '../engine/random'
import { possessionQuality } from '../models/types'
import type { BallState, PlayerDefinition, PlayerState } from '../models/types'
import { controlChance, interceptChance, tackleChance } from './probabilities'

export interface PossessionContext {
  ball: BallState
  players: readonly PlayerState[]
  definitions: ReadonlyMap<string, PlayerDefinition>
  random: Random
  /** Seconds remaining before the ball can change hands again. */
  lockSeconds: number
  /** Reports each tackle attempt with whether it dispossessed the carrier. */
  onTackle?: (tacklerId: string, carrierId: string, success: boolean) => void
}

function distanceToBall(p: PlayerState, ball: BallState): number {
  return Math.hypot(p.x - ball.x, p.y - ball.y)
}

function pressureOn(player: PlayerState, players: readonly PlayerState[]): number {
  return players.filter(
    (o) =>
      o.teamId !== player.teamId &&
      Math.hypot(o.x - player.x, o.y - player.y) <= POSSESSION.pressureRadius,
  ).length
}

function giveBall(ctx: PossessionContext, player: PlayerState): void {
  ctx.ball.mode = 'CONTROLLED'
  ctx.ball.ownerPlayerId = player.playerId
  ctx.ball.lastTouchPlayerId = player.playerId
  ctx.ball.lastTouchTeamId = player.teamId
  ctx.ball.vx = 0
  ctx.ball.vy = 0
  ctx.ball.intendedReceiverId = undefined
  ctx.lockSeconds = POSSESSION.possessionLockSeconds
}

/**
 * Ball in flight: any player near it may touch it. Teammates of the passer receive it,
 * opponents intercept it.
 */
function attemptReceiveOrIntercept(ctx: PossessionContext): void {
  const { ball, players, definitions, random } = ctx
  const ballSpeedRatio = Math.min(1, Math.hypot(ball.vx, ball.vy) / SIM.ballKickSpeed)
  const candidates = players
    .filter((p) => p.cooldownSeconds <= 0 && distanceToBall(p, ball) <= POSSESSION.controlRadius)
    .sort((a, b) => distanceToBall(a, ball) - distanceToBall(b, ball))

  for (const candidate of candidates) {
    const { attributes } = definitions.get(candidate.playerId)!
    const isTeammate = candidate.teamId === ball.lastTouchTeamId
    const chance = isTeammate
      ? controlChance(attributes.ballControl, ballSpeedRatio * 0.5, pressureOn(candidate, players))
      : interceptChance(attributes.defend, ballSpeedRatio)
    if (random() < chance) {
      giveBall(ctx, candidate)
      return
    }
    candidate.cooldownSeconds = PASSING.failedReceiveCooldownSeconds
  }
}

/** Loose ball: nearby players attempt control, the best-placed successful attempt wins it. */
function attemptControl(ctx: PossessionContext): void {
  const { ball, players, definitions, random } = ctx
  const ballSpeedRatio = Math.min(1, Math.hypot(ball.vx, ball.vy) / SIM.ballKickSpeed)
  const candidates = players
    .filter((p) => p.cooldownSeconds <= 0 && distanceToBall(p, ball) <= POSSESSION.controlRadius)
    .sort((a, b) => distanceToBall(a, ball) - distanceToBall(b, ball))

  // Everyone close enough contests the ball: first touch uses ballControl, and among those who
  // get a touch the winner is decided by attack + ballControl (side that last had it) or defend.
  const winners: { player: PlayerState; score: number }[] = []
  for (const candidate of candidates) {
    const { attributes } = definitions.get(candidate.playerId)!
    if (
      random() <
      controlChance(attributes.ballControl, ballSpeedRatio, pressureOn(candidate, players))
    ) {
      const attacking = candidate.teamId === ball.lastTouchTeamId
      const score = attacking ? possessionQuality(attributes) : attributes.defend
      winners.push({ player: candidate, score: score + random() * 20 })
    } else {
      candidate.cooldownSeconds = POSSESSION.failedControlCooldownSeconds
    }
  }
  if (winners.length === 0) return
  winners.sort((a, b) => b.score - a.score)
  for (const loser of winners.slice(1)) {
    loser.player.cooldownSeconds = POSSESSION.failedControlCooldownSeconds
  }
  giveBall(ctx, winners[0].player)
}

/** Controlled ball: one opposing player at a time may attempt a tackle. */
function attemptTackle(ctx: PossessionContext): void {
  const { ball, players, definitions, random } = ctx
  const carrier = players.find((p) => p.playerId === ball.ownerPlayerId)
  if (!carrier) return

  const tackler = players
    .filter(
      (p) =>
        p.teamId !== carrier.teamId &&
        p.cooldownSeconds <= 0 &&
        distanceToBall(p, ball) <= POSSESSION.tackleRadius,
    )
    .sort((a, b) => distanceToBall(a, ball) - distanceToBall(b, ball))[0]
  if (!tackler) return

  tackler.cooldownSeconds = POSSESSION.tackleCooldownSeconds
  const chance = tackleChance(
    definitions.get(tackler.playerId)!.attributes.defend,
    possessionQuality(definitions.get(carrier.playerId)!.attributes),
    pressureOn(carrier, players),
  )
  if (random() >= chance) {
    ctx.onTackle?.(tackler.playerId, carrier.playerId, false)
    return
  }
  ctx.onTackle?.(tackler.playerId, carrier.playerId, true)
  carrier.cooldownSeconds = POSSESSION.tackleCooldownSeconds
  if (random() < POSSESSION.knockLooseShare) {
    const angle = Math.atan2(ball.y - tackler.y, ball.x - tackler.x)
    ball.mode = 'LOOSE'
    ball.ownerPlayerId = undefined
    ball.vx = Math.cos(angle) * POSSESSION.knockLooseSpeed
    ball.vy = Math.sin(angle) * POSSESSION.knockLooseSpeed
    ctx.lockSeconds = POSSESSION.possessionLockSeconds
  } else {
    giveBall(ctx, tackler)
  }
}

/** Runs one step of possession logic. Mutates ball, players' cooldowns and ctx.lockSeconds. */
export function stepPossession(ctx: PossessionContext, dt: number): void {
  for (const p of ctx.players) p.cooldownSeconds = Math.max(0, p.cooldownSeconds - dt)
  ctx.lockSeconds = Math.max(0, ctx.lockSeconds - dt)
  if (ctx.lockSeconds > 0) return

  if (ctx.ball.mode === 'LOOSE') attemptControl(ctx)
  else if (ctx.ball.mode === 'PASSING') attemptReceiveOrIntercept(ctx)
  else if (ctx.ball.mode === 'CONTROLLED') attemptTackle(ctx)
}
