import { PASSING, POSSESSION, SIM } from '../config/constants'
import { createKickoffSetup, defendingSides, type Half, type PitchSide } from '../entities/Team'
import { PITCH } from '../models/pitch'
import type { BallState, PlayerState, Point, TeamDefinition } from '../models/types'
import { buildRenderSnapshot } from '../rendering/buildRenderSnapshot'
import type { RenderSnapshot } from '../rendering/renderSnapshot'
import { nearestPlayer, stepBall } from '../systems/BallSystem'
import { movePlayer, separationFor } from '../systems/MovementSystem'
import { choosePassTarget, launchPass, pressureCount, wantsToPass } from '../systems/PassingSystem'
import { stepPossession } from '../systems/PossessionSystem'
import { decideTargets } from '../systems/PlayerAI'
import type { MatchEvent, MatchEventType } from './matchEvents'
import { createRandom, type Random } from './random'

interface ActivePass {
  passerId: string
  teamId: string
  receiverId: string
  looseSeconds: number
}

/** Owns the mutable match state and advances it one fixed step at a time. */
export class Simulation {
  players: PlayerState[]
  ball: BallState
  possessionTeamId?: string
  elapsedSeconds = 0
  readonly events: MatchEvent[] = []

  private readonly sides: Record<string, PitchSide>
  private readonly targets = new Map<string, Point>()
  private readonly definitions
  private decisionTimer = 0
  private possessionLock = 0
  private activePass?: ActivePass
  private heldOwnerId?: string
  private heldSeconds = 0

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
    // A pass that ends out of play or in the goal without a touch failed. A pass that lands as a
    // loose ball stays open for a short grace period so the receiver can still take it.
    if (this.activePass) {
      const mode = this.ball.mode
      if (mode === 'LOOSE') {
        this.activePass.looseSeconds += dt
        if (this.activePass.looseSeconds > PASSING.looseGraceSeconds)
          this.resolvePass('PASS_FAILED')
      } else if (mode !== 'PASSING') {
        this.resolvePass('PASS_FAILED')
      }
    }

    const context = {
      ball: this.ball,
      players: this.players,
      definitions: this.definitions,
      random: this.random,
      lockSeconds: this.possessionLock,
    }
    stepPossession(context, dt)
    this.possessionLock = context.lockSeconds
    if (this.activePass && this.ball.mode === 'CONTROLLED') this.resolvePassByTouch()

    this.possessionTeamId = this.ball.ownerPlayerId
      ? this.players.find((p) => p.playerId === this.ball.ownerPlayerId)?.teamId
      : this.possessionTeamId
    this.elapsedSeconds += dt
    this.trackHoldTime(dt)
  }

  /** Development helper: releases the ball in a random direction. Replaced by real shots later. */
  kickBall(): void {
    this.abortPass()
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
    this.abortPass()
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
    this.decidePass()
  }

  private trackHoldTime(dt: number): void {
    if (this.ball.mode === 'CONTROLLED' && this.ball.ownerPlayerId === this.heldOwnerId) {
      this.heldSeconds += dt
    } else {
      this.heldOwnerId = this.ball.mode === 'CONTROLLED' ? this.ball.ownerPlayerId : undefined
      this.heldSeconds = 0
    }
  }

  private decidePass(): void {
    const ball = this.ball
    if (ball.mode !== 'CONTROLLED' || this.possessionLock > 0) return
    const passer = this.players.find((p) => p.playerId === ball.ownerPlayerId)
    if (!passer || passer.cooldownSeconds > 0) return
    if (Math.hypot(passer.x - ball.x, passer.y - ball.y) > SIM.ballPickupRadius) return

    const pressure = pressureCount(passer, this.players)
    if (!wantsToPass(this.heldSeconds, pressure, this.random, SIM.decisionsPerSecond)) return

    const direction = this.sides[passer.teamId] === 'LEFT' ? 1 : -1
    const receiver = choosePassTarget(passer, this.players, this.definitions, direction)
    if (!receiver) return

    launchPass(
      ball,
      passer,
      receiver,
      this.definitions.get(passer.playerId)!.rating,
      pressure,
      this.random,
    )
    this.activePass = {
      passerId: passer.playerId,
      teamId: passer.teamId,
      receiverId: receiver.playerId,
      looseSeconds: 0,
    }
    this.recordPassEvent('PASS_ATTEMPT', receiver.playerId)
  }

  private recordPassEvent(type: MatchEventType, otherPlayerId?: string): void {
    const pass = this.activePass
    if (!pass) return
    this.events.push({
      type,
      timeSeconds: this.elapsedSeconds,
      teamId: pass.teamId,
      playerId: pass.passerId,
      otherPlayerId,
    })
  }

  private resolvePass(type: MatchEventType, otherPlayerId?: string): void {
    this.recordPassEvent(type, otherPlayerId)
    this.activePass = undefined
  }

  /** A touch ended the flight: a teammate completes the pass, an opponent intercepts it. */
  private resolvePassByTouch(): void {
    const pass = this.activePass
    const owner = this.players.find((p) => p.playerId === this.ball.ownerPlayerId)
    if (!pass || !owner) {
      this.resolvePass('PASS_FAILED')
    } else if (owner.teamId === pass.teamId) {
      this.resolvePass('PASS_COMPLETE', owner.playerId)
    } else {
      this.resolvePass('PASS_INTERCEPTED', owner.playerId)
    }
  }

  private abortPass(): void {
    if (this.activePass) this.resolvePass('PASS_FAILED')
  }
}
