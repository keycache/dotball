import { MATCH, PASSING, POSSESSION, SHOOTING, SIM, TRANSITION } from '../config/constants'
import { createKickoffSetup, defendingSides, type Half, type PitchSide } from '../entities/Team'
import { PITCH } from '../models/pitch'
import { placementQuality } from '../models/types'
import type { BallState, MatchPhase, PlayerState, Point, TeamDefinition } from '../models/types'
import { buildRenderSnapshot } from '../rendering/buildRenderSnapshot'
import type { RenderSnapshot } from '../rendering/renderSnapshot'
import { nearestPlayer, stepBall } from '../systems/BallSystem'
import { movePlayer, separationFor } from '../systems/MovementSystem'
import { choosePassTarget, launchPass, pressureCount, wantsToPass } from '../systems/PassingSystem'
import { stepPossession } from '../systems/PossessionSystem'
import { decideTargets } from '../systems/PlayerAI'
import { attackedGoalLineX, attemptSave, launchShot, shotScore } from '../systems/ShootingSystem'
import {
  computeScore,
  computeTeamStats,
  possessionPercentages,
  type MatchEvent,
  type MatchEventType,
  type TeamStats,
} from './matchEvents'
import { createRandom, type Random } from './random'
import { PenaltyShootout } from './PenaltyShootout'

export const POSSESSION_BUCKET_SECONDS = 5

/** Shot position normalised to the attack: x is the share of pitch length to the goal, y across. */
function shotOrigin(shooter: PlayerState, goalLineX: number): { x: number; y: number } {
  const { y, width, height } = PITCH.boundary
  return {
    x: Math.min(1, Math.abs(goalLineX - shooter.x) / width),
    y: Math.min(1, Math.max(0, (shooter.y - y) / height)),
  }
}

interface ActivePass {
  passerId: string
  teamId: string
  receiverId: string
  looseSeconds: number
}

interface ActiveShot {
  shooterId: string
  teamId: string
  onTarget: boolean
  saveAttempted: boolean
}

export type { MatchPhase }

export interface SimulationOptions {
  /** Length of each half in simulation seconds; unlimited when omitted. */
  halfDurationSeconds?: number
  /** Wait in PRE_MATCH until start() is called instead of playing immediately. */
  startInPreMatch?: boolean
  /** A tie after the second half goes to extra time and then a penalty shootout. */
  requireWinner?: boolean
  /** Length of each extra-time half in simulation seconds. */
  extraTimeHalfSeconds?: number
}

/** Owns the mutable match state and advances it one fixed step at a time. */
export class Simulation {
  players: PlayerState[]
  ball: BallState
  possessionTeamId?: string
  /** Total simulated match time; does not advance during pauses, goal freezes or breaks. */
  elapsedSeconds = 0
  phase: MatchPhase
  halfElapsedSeconds = 0
  readonly halfDurationSeconds: number
  readonly extraTimeHalfSeconds: number
  /** True once extra time has started. */
  wentToExtraTime = false
  private readonly requireWinner: boolean
  private shootout?: PenaltyShootout /** Seconds each team has held the ball under control. */
  readonly possessionSeconds: Record<string, number>
  /** Controlled-ball seconds per team in consecutive buckets of match time. */
  readonly possessionBuckets: Record<string, number>[] = []
  readonly events: MatchEvent[] = []

  private sides: Record<string, PitchSide>
  private readonly targets = new Map<string, Point>()
  private readonly definitions
  private decisionTimer = 0
  private possessionLock = 0
  private transitionSeconds = 0
  private activePass?: ActivePass
  private activeShot?: ActiveShot
  private heldOwnerId?: string
  private heldSeconds = 0
  /** Remaining freeze after a goal; match time does not advance while it counts down. */
  private goalPauseSeconds = 0
  private restartTeamId?: string

  constructor(
    private readonly teams: readonly [TeamDefinition, TeamDefinition],
    private half: Half = 1,
    private readonly random: Random = createRandom(1),
    options: SimulationOptions = {},
  ) {
    this.halfDurationSeconds = options.halfDurationSeconds ?? Infinity
    this.extraTimeHalfSeconds = options.extraTimeHalfSeconds ?? MATCH.extraTimeHalfSeconds
    this.requireWinner = options.requireWinner ?? false
    this.possessionSeconds = Object.fromEntries(teams.map((t) => [t.id, 0]))
    this.phase = options.startInPreMatch ? 'PRE_MATCH' : half === 1 ? 'FIRST_HALF' : 'SECOND_HALF'
    const setup = createKickoffSetup(teams, half)
    this.players = setup.players
    this.ball = setup.ball
    this.possessionTeamId = setup.possessionTeamId
    this.sides = defendingSides(teams, half)
    this.definitions = new Map(teams.flatMap((t) => t.players.map((p) => [p.id, p] as const)))
    this.decide()
  }

  /** Whether the clock is running and players are in play. */
  get isPlaying(): boolean {
    return (
      this.phase === 'FIRST_HALF' ||
      this.phase === 'SECOND_HALF' ||
      this.phase === 'EXTRA_TIME_1' ||
      this.phase === 'EXTRA_TIME_2' ||
      this.phase === 'PENALTIES'
    )
  }

  /** Kicks off the first half from PRE_MATCH. */
  start(): void {
    if (this.phase === 'PRE_MATCH') this.phase = 'FIRST_HALF'
  }

  /**
   * Plays ahead instantly. 'period' runs to the end of the current half; 'match' runs through
   * every remaining half, including extra time, and stops at full-time or when a shootout begins.
   */
  fastForward(target: 'period' | 'match'): void {
    const maxSteps = 60 * 60 * 20
    let steps = 0
    const live = () =>
      this.phase === 'FIRST_HALF' ||
      this.phase === 'SECOND_HALF' ||
      this.phase === 'EXTRA_TIME_1' ||
      this.phase === 'EXTRA_TIME_2'
    if (!live()) return
    while (steps++ < maxSteps) {
      if (live()) {
        this.step()
        continue
      }
      if (target === 'period') return
      if (this.phase === 'HALF_TIME') this.startSecondHalf()
      else if (this.phase === 'EXTRA_TIME_BREAK') this.startExtraTime()
      else if (this.phase === 'EXTRA_TIME_HALF_TIME') this.startExtraTimeSecondHalf()
      else return
    }
  }

  /** Leaves half-time: sides switch and the second half starts with Spain's kickoff. */
  startSecondHalf(): void {
    if (this.phase !== 'HALF_TIME') return
    this.beginPeriod(2, 'SECOND_HALF')
  }

  /** Leaves the break after a tied second half; extra time starts like a first half. */
  startExtraTime(): void {
    if (this.phase !== 'EXTRA_TIME_BREAK') return
    this.wentToExtraTime = true
    this.beginPeriod(1, 'EXTRA_TIME_1')
  }

  /** Sides switch for the second extra-time half. */
  startExtraTimeSecondHalf(): void {
    if (this.phase !== 'EXTRA_TIME_HALF_TIME') return
    this.beginPeriod(2, 'EXTRA_TIME_2')
  }

  private beginPeriod(half: Half, phase: MatchPhase): void {
    this.half = half
    this.sides = defendingSides(this.teams, half)
    this.halfElapsedSeconds = 0
    this.phase = phase
    this.restartTeamId = undefined
    this.resetToKickoff()
  }

  private get periodSeconds(): number {
    return this.phase === 'EXTRA_TIME_1' || this.phase === 'EXTRA_TIME_2'
      ? this.extraTimeHalfSeconds
      : this.halfDurationSeconds
  }

  /** Seconds left in the current half or extra-time half. */
  get remainingSeconds(): number {
    return Math.max(0, this.periodSeconds - this.halfElapsedSeconds)
  }

  /** Penalty shootout tally; zero unless a shootout has been played. */
  shootoutScore(teamId: string): number {
    return this.shootout?.score(teamId) ?? 0
  }

  get penaltyShootout(): PenaltyShootout | undefined {
    return this.shootout
  }

  /** Winning team once the match is over: higher score, else the shootout winner. */
  get winnerId(): string | undefined {
    if (this.phase !== 'FULL_TIME') return undefined
    const [a, b] = this.teams
    const diff = this.score(a.id) - this.score(b.id)
    if (diff !== 0) return diff > 0 ? a.id : b.id
    return this.shootout?.winnerTeamId
  }

  private endHalfIfTimeUp(): void {
    if (this.halfElapsedSeconds < this.periodSeconds) return
    this.activePass = undefined
    this.activeShot = undefined
    const tied = this.score(this.teams[0].id) === this.score(this.teams[1].id)
    switch (this.phase) {
      case 'FIRST_HALF':
        this.phase = 'HALF_TIME'
        break
      case 'SECOND_HALF':
        this.phase = this.requireWinner && tied ? 'EXTRA_TIME_BREAK' : 'FULL_TIME'
        break
      case 'EXTRA_TIME_1':
        this.phase = 'EXTRA_TIME_HALF_TIME'
        break
      default:
        if (tied) this.startShootout()
        else this.phase = 'FULL_TIME'
    }
  }

  private startShootout(): void {
    this.phase = 'PENALTIES'
    this.shootout = new PenaltyShootout(
      this.teams,
      this.players,
      this.ball,
      this.definitions,
      this.random,
      this.events,
      () => this.elapsedSeconds,
    )
    this.possessionTeamId = undefined
  }

  step(dt: number = SIM.stepSeconds): void {
    if (!this.isPlaying) return
    if (this.phase === 'PENALTIES') {
      this.shootout!.step(dt)
      if (this.shootout!.finished) this.phase = 'FULL_TIME'
      return
    }
    if (this.goalPauseSeconds > 0) {
      this.goalPauseSeconds -= dt
      if (this.goalPauseSeconds <= 0) this.restartAfterGoal()
      return
    }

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
        (dribbling ? POSSESSION.dribbleSpeedScale : 1) * this.transitionSpeedScale(state),
      )
    }

    stepBall(this.ball, this.players, dt)
    if (this.ball.mode === 'GOAL') {
      this.handleGoal()
      return
    }
    this.updateShot()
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
      onTackle: (tacklerId: string, carrierId: string, success: boolean) =>
        this.recordTackle(tacklerId, carrierId, success),
    }
    stepPossession(context, dt)
    this.possessionLock = context.lockSeconds
    if (this.activePass && this.ball.mode === 'CONTROLLED') this.resolvePassByTouch()

    const previousPossessor = this.possessionTeamId
    this.possessionTeamId = this.ball.ownerPlayerId
      ? this.players.find((p) => p.playerId === this.ball.ownerPlayerId)?.teamId
      : this.possessionTeamId
    if (previousPossessor && this.possessionTeamId !== previousPossessor) {
      this.transitionSeconds = TRANSITION.windowSeconds
    }
    this.transitionSeconds = Math.max(0, this.transitionSeconds - dt)
    // Possession counts controlled-ball time only; loose and in-flight balls are excluded.
    if (this.ball.mode === 'CONTROLLED' && this.possessionTeamId) {
      this.possessionSeconds[this.possessionTeamId] += dt
      const bucket = Math.floor(this.elapsedSeconds / POSSESSION_BUCKET_SECONDS)
      while (this.possessionBuckets.length <= bucket) {
        this.possessionBuckets.push(Object.fromEntries(this.teams.map((t) => [t.id, 0])))
      }
      this.possessionBuckets[bucket][this.possessionTeamId] += dt
    }
    this.elapsedSeconds += dt
    this.halfElapsedSeconds += dt
    this.trackHoldTime(dt)
    this.endHalfIfTimeUp()
  }

  /** For a few seconds after possession changes, the new attackers and the defenders use their transition attributes. */
  private transitionSpeedScale(state: PlayerState): number {
    if (this.transitionSeconds <= 0) return 1
    const { attributes } = this.definitions.get(state.playerId)!
    const value =
      state.teamId === this.possessionTeamId
        ? attributes.transitionToAttack
        : attributes.transitionToDefense
    return 1 + TRANSITION.speedSpread * ((value - 60) / 40)
  }

  /** Development helper: releases the ball in a random direction. */
  kickBall(): void {
    if (this.goalPauseSeconds > 0) return
    this.abortPass()
    this.abortShot()
    const angle = this.random() * Math.PI * 2
    const ball = this.ball
    const kicker = this.players.find((p) => p.playerId === ball.ownerPlayerId)
    if (kicker) kicker.cooldownSeconds = POSSESSION.tackleCooldownSeconds
    ball.mode = 'LOOSE'
    ball.ownerPlayerId = undefined
    ball.vx = Math.cos(angle) * SIM.ballKickSpeed
    ball.vy = Math.sin(angle) * SIM.ballKickSpeed
  }

  /** Development helper: the nearest player to the ball takes it. */
  giveBallToNearest(): void {
    if (this.goalPauseSeconds > 0) return
    this.abortPass()
    this.abortShot()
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
    const direction = this.sides[passer.teamId] === 'LEFT' ? 1 : -1
    const option = choosePassTarget(passer, this.players, this.definitions, direction)

    const goalLineX = attackedGoalLineX(this.sides[passer.teamId])
    const shooting = shotScore(passer, goalLineX, pressure)
    if (
      shooting >= SHOOTING.minScore &&
      shooting > (option?.score ?? -1) &&
      this.random() < SHOOTING.shootChancePerDecision
    ) {
      this.takeShot(passer, goalLineX, pressure)
      return
    }

    if (!wantsToPass(this.heldSeconds, pressure, this.random, SIM.decisionsPerSecond)) return
    if (!option) return
    const receiver = option.player

    const passerAttributes = this.definitions.get(passer.playerId)!.attributes
    launchPass(
      ball,
      passer,
      receiver,
      placementQuality(passerAttributes),
      passerAttributes.shotPower,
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

  private takeShot(shooter: PlayerState, goalLineX: number, pressure: number): void {
    const shooterAttributes = this.definitions.get(shooter.playerId)!.attributes
    const result = launchShot(
      this.ball,
      shooter,
      placementQuality(shooterAttributes),
      shooterAttributes.shotPower,
      goalLineX,
      pressure,
      this.random,
    )
    this.activeShot = {
      shooterId: shooter.playerId,
      teamId: shooter.teamId,
      onTarget: result.onTarget,
      saveAttempted: false,
    }
    this.events.push({
      type: 'SHOT',
      timeSeconds: this.elapsedSeconds,
      teamId: shooter.teamId,
      playerId: shooter.playerId,
      onTarget: result.onTarget,
      ...shotOrigin(shooter, goalLineX),
    })
  }

  private resolveShot(type: MatchEventType, otherPlayerId?: string): void {
    const shot = this.activeShot
    if (!shot) return
    this.events.push({
      type,
      timeSeconds: this.elapsedSeconds,
      teamId: shot.teamId,
      playerId: shot.shooterId,
      otherPlayerId,
    })
    this.activeShot = undefined
  }

  private abortShot(): void {
    if (this.activeShot) this.resolveShot('SHOT_MISSED')
  }

  /** Keeper save attempt for on-target shots, and miss detection once the shot is no longer live. */
  private updateShot(): void {
    const shot = this.activeShot
    if (!shot) return
    const ball = this.ball

    if (ball.mode !== 'SHOT') {
      this.resolveShot('SHOT_MISSED')
      return
    }
    if (!shot.onTarget || shot.saveAttempted) return

    const keeper = this.players.find(
      (p) => p.teamId !== shot.teamId && this.definitions.get(p.playerId)!.position === 'GK',
    )
    if (!keeper || Math.hypot(keeper.x - ball.x, keeper.y - ball.y) > SHOOTING.saveReach) return

    shot.saveAttempted = true
    if (
      !attemptSave(
        ball,
        keeper,
        this.definitions.get(keeper.playerId)!.attributes.defend,
        this.random,
      )
    ) {
      return
    }

    this.resolveShot('SHOT_SAVED', keeper.playerId)
    ball.lastTouchPlayerId = keeper.playerId
    ball.lastTouchTeamId = keeper.teamId
    ball.targetX = undefined
    ball.targetY = undefined
    if (this.random() < SHOOTING.saveHoldShare) {
      ball.mode = 'CONTROLLED'
      ball.ownerPlayerId = keeper.playerId
      ball.vx = 0
      ball.vy = 0
      this.possessionLock = POSSESSION.possessionLockSeconds
    } else {
      // Parried back into play, away from the goal.
      const away = keeper.x < PITCH.length / 2 ? 1 : -1
      const angle = (this.random() - 0.5) * 1.6
      ball.mode = 'LOOSE'
      ball.ownerPlayerId = undefined
      ball.vx = Math.cos(angle) * away * SHOOTING.parrySpeed
      ball.vy = Math.sin(angle) * SHOOTING.parrySpeed
      keeper.cooldownSeconds = POSSESSION.tackleCooldownSeconds
    }
  }

  /** Called once when the ball first settles in a goal mouth; starts the freeze before the restart. */
  private handleGoal(): void {
    const goalSide: PitchSide = this.ball.x < PITCH.length / 2 ? 'LEFT' : 'RIGHT'
    const conceding = this.teams.find((t) => this.sides[t.id] === goalSide)!
    const scoring = this.teams.find((t) => t.id !== conceding.id)!

    this.abortPass()
    this.resolveShot('SHOT_SCORED')
    this.events.push({
      type: 'GOAL',
      timeSeconds: this.elapsedSeconds,
      teamId: scoring.id,
      playerId: this.ball.lastTouchPlayerId ?? '',
    })
    this.restartTeamId = conceding.id
    this.goalPauseSeconds = SHOOTING.goalPauseSeconds
  }

  /** Resets everyone to kickoff positions at the centre; the conceding team kicks off. */
  private restartAfterGoal(): void {
    this.resetToKickoff()
    this.restartTeamId = undefined
  }

  private resetToKickoff(): void {
    const setup = createKickoffSetup(this.teams, this.half, this.restartTeamId)
    this.players = setup.players
    this.ball = setup.ball
    this.possessionTeamId = setup.possessionTeamId
    this.possessionLock = 0
    this.activePass = undefined
    this.activeShot = undefined
    this.heldOwnerId = undefined
    this.heldSeconds = 0
    this.targets.clear()
    this.decide()
  }

  score(teamId: string): number {
    return computeScore(this.events, teamId)
  }

  /** Team-level statistics for both teams, in team order, derived from events and counters. */
  teamStats(): [TeamStats, TeamStats] {
    const [a, b] = this.teams
    const [pa, pb] = possessionPercentages(this.possessionSeconds, [a.id, b.id])
    return [
      computeTeamStats(this.events, a.id, b.id, pa),
      computeTeamStats(this.events, b.id, a.id, pb),
    ]
  }

  private recordTackle(tacklerId: string, carrierId: string, success: boolean): void {
    const teamId = this.players.find((p) => p.playerId === tacklerId)!.teamId
    const base = { timeSeconds: this.elapsedSeconds, teamId, playerId: tacklerId }
    this.events.push({ ...base, type: 'TACKLE_ATTEMPT', otherPlayerId: carrierId })
    if (success) this.events.push({ ...base, type: 'TACKLE_WON', otherPlayerId: carrierId })
  }
}
