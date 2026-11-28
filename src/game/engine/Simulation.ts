import { POSSESSION, SIM } from '../config/constants'
import { createKickoffSetup, defendingSides, type Half, type PitchSide } from '../entities/Team'
import { PITCH } from '../models/pitch'
import type { BallState, PlayerState, Point, TeamDefinition } from '../models/types'
import { buildRenderSnapshot } from '../rendering/buildRenderSnapshot'
import type { RenderSnapshot } from '../rendering/renderSnapshot'
import { nearestPlayer, stepBall } from '../systems/BallSystem'
import { movePlayer, separationFor } from '../systems/MovementSystem'
import { stepPossession } from '../systems/PossessionSystem'
import { decideTargets } from '../systems/PlayerAI'
import { createRandom, type Random } from './random'

/** Owns the mutable match state and advances it one fixed step at a time. */
export class Simulation {
  players: PlayerState[]
  ball: BallState
  possessionTeamId?: string
  elapsedSeconds = 0

  private readonly sides: Record<string, PitchSide>
  private readonly targets = new Map<string, Point>()
  private readonly definitions
  private decisionTimer = 0
  private possessionLock = 0

  constructor(
    private readonly teams: readonly [TeamDefinition, TeamDefinition],
    half: Half = 1,
    private readonly random: Random = createRandom(1),
  ) {
    const setup = createKickoffSetup(teams, half)
    this.players = setup.players
    this.ball = setup.ball
    this.possessionTeamId = setup.possessionTeamId
    this.sides = defendingSides(teams, half)
    this.definitions = new Map(teams.flatMap((t) => t.players.map((p) => [p.id, p] as const)))
    this.decide()
  }

  step(dt: number = SIM.stepSeconds): void {
    this.decisionTimer -= dt
    if (this.decisionTimer <= 0) this.decide()

    for (const state of this.players) {
      const target = this.targets.get(state.playerId) ?? { x: state.x, y: state.y }
      const dribbling =
        this.ball.mode === 'CONTROLLED' &&
        this.ball.ownerPlayerId === state.playerId &&
        Math.hypot(state.x - this.ball.x, state.y - this.ball.y) <= SIM.ballPickupRadius
      movePlayer(
        state,
        this.definitions.get(state.playerId)!,
        target,
        separationFor(state, this.players),
        dt,
        dribbling ? POSSESSION.dribbleSpeedScale : 1,
      )
    }

    stepBall(this.ball, this.players, dt)
    const context = {
      ball: this.ball,
      players: this.players,
      definitions: this.definitions,
      random: this.random,
      lockSeconds: this.possessionLock,
    }
    stepPossession(context, dt)
    this.possessionLock = context.lockSeconds
    this.possessionTeamId = this.ball.ownerPlayerId
      ? this.players.find((p) => p.playerId === this.ball.ownerPlayerId)?.teamId
      : this.possessionTeamId
    this.elapsedSeconds += dt
  }

  /** Development helper: releases the ball in a random direction. Replaced by real passes/shots later. */
  kickBall(): void {
    const angle = this.random() * Math.PI * 2
    const ball = this.ball
    if (ball.mode === 'GOAL') {
      ball.x = PITCH.centreSpot.x
      ball.y = PITCH.centreSpot.y
    }
    const kicker = this.players.find((p) => p.playerId === ball.ownerPlayerId)
    if (kicker) kicker.cooldownSeconds = POSSESSION.tackleCooldownSeconds
    ball.mode = 'LOOSE'
    ball.ownerPlayerId = undefined
    ball.vx = Math.cos(angle) * SIM.ballKickSpeed
    ball.vy = Math.sin(angle) * SIM.ballKickSpeed
  }

  /** Development helper: the nearest player to the ball takes it. */
  giveBallToNearest(): void {
    const taker = nearestPlayer(this.players, this.ball.x, this.ball.y)
    this.ball.mode = 'CONTROLLED'
    this.ball.ownerPlayerId = taker.playerId
    this.ball.vx = 0
    this.ball.vy = 0
  }

  getSnapshot(): RenderSnapshot {
    return buildRenderSnapshot(this.teams, this.players, this.ball)
  }

  private decide(): void {
    decideTargets(this.teams, this.players, this.ball, this.sides, this.targets)
    this.decisionTimer = 1 / SIM.decisionsPerSecond
  }
}
