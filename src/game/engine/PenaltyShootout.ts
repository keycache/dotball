import { PENALTIES, SHOOTING } from '../config/constants'
import { PITCH } from '../models/pitch'
import { FIELD_LENGTH, FIELD_WIDTH } from '../models/types'
import type { BallState, PlayerDefinition, PlayerState, TeamDefinition } from '../models/types'
import { clamp, powerSpeedFactor } from '../systems/probabilities'
import type { MatchEvent } from './matchEvents'
import type { Random } from './random'

export type PenaltyOutcome = 'SCORED' | 'SAVED' | 'MISSED'
type KickStage = 'SETUP' | 'FLIGHT' | 'RESULT'

export interface PenaltyKick {
  teamId: string
  playerId: string
  outcome: PenaltyOutcome
}

interface KickInFlight {
  kickerId: string
  keeperId: string
  teamId: string
  outcome: PenaltyOutcome
  ballFrom: { x: number; y: number }
  ballTo: { x: number; y: number }
  keeperFrom: { x: number; y: number }
  keeperTo: { x: number; y: number }
  flightSeconds: number
}

/** Distance behind the ball at which the kicker stands. */
const KICKER_OFFSET = 22
const KEEPER_LINE_OFFSET = 6
/** Players not involved wait on the halfway line, the two teams on either side of it. */
const WAITING_LINE_OFFSET = 40

/**
 * A penalty shootout played at the right-hand goal: kicker, ball and keeper dive are moved on the
 * pitch, so the normal renderer shows it. Rules: 5 kicks each, ending early once one team cannot be
 * caught, then sudden death. It only moves the players and ball it is given and appends events.
 */
export class PenaltyShootout {
  readonly kicks: PenaltyKick[] = []
  finished = false
  winnerTeamId?: string

  private stage: KickStage = 'SETUP'
  private stageSeconds = 0
  private current?: KickInFlight
  private readonly taken: Record<string, number> = {}
  private readonly scored: Record<string, number> = {}
  private readonly order: Record<string, string[]> = {}
  private readonly home = new Map<string, { x: number; y: number }>()
  private readonly firstTeamId: string

  constructor(
    private readonly teams: readonly [TeamDefinition, TeamDefinition],
    private readonly players: PlayerState[],
    private readonly ball: BallState,
    private readonly definitions: ReadonlyMap<string, PlayerDefinition>,
    private readonly random: Random,
    private readonly events: MatchEvent[],
    private readonly now: () => number,
  ) {
    for (const team of teams) {
      this.taken[team.id] = 0
      this.scored[team.id] = 0
      this.order[team.id] = kickOrder(team)
    }
    this.firstTeamId = teams[random() < 0.5 ? 0 : 1].id
    this.placeWaitingPlayers()
    this.prepareKick()
  }

  score(teamId: string): number {
    return this.scored[teamId] ?? 0
  }

  kicksTaken(teamId: string): number {
    return this.taken[teamId] ?? 0
  }

  /** Team about to take, or taking, the current kick. */
  get kickingTeamId(): string {
    return this.teamForKick(this.kickIndex()).id
  }

  get currentStage(): KickStage {
    return this.stage
  }

  step(dt: number): void {
    if (this.finished) return
    this.stageSeconds += dt

    if (this.stage === 'SETUP') {
      if (this.stageSeconds >= PENALTIES.setupSeconds) this.takeKick()
    } else if (this.stage === 'FLIGHT') {
      this.animate()
      if (this.stageSeconds >= this.current!.flightSeconds) this.resolveKick()
    } else if (this.stageSeconds >= PENALTIES.resultSeconds) {
      if (this.winnerTeamId) {
        this.finished = true
      } else {
        this.prepareKick()
      }
    }
  }

  /** Index (from 0) of the kick being prepared or taken, counting every kick of both teams. */
  private kickIndex(): number {
    const done = this.kicks.length
    return this.stage === 'RESULT' ? done - 1 : done
  }

  private teamForKick(index: number): TeamDefinition {
    const [a, b] = this.teams
    const first = a.id === this.firstTeamId ? a : b
    const second = first === a ? b : a
    return index % 2 === 0 ? first : second
  }

  private statePlayer(id: string): PlayerState {
    return this.players.find((p) => p.playerId === id)!
  }

  private placeWaitingPlayers(): void {
    for (const team of this.teams) {
      const ids = this.players.filter((p) => p.teamId === team.id).map((p) => p.playerId)
      const side = team.id === this.firstTeamId ? -1 : 1
      ids.forEach((id, i) => {
        const y = FIELD_WIDTH * 0.12 + ((FIELD_WIDTH * 0.76) / Math.max(1, ids.length - 1)) * i
        this.home.set(id, { x: PITCH.halfwayX + side * WAITING_LINE_OFFSET, y })
      })
    }
    for (const state of this.players) this.moveTo(state, this.home.get(state.playerId)!)
  }

  private moveTo(state: PlayerState, at: { x: number; y: number }, facing?: number): void {
    state.x = at.x
    state.y = at.y
    state.vx = 0
    state.vy = 0
    state.action = 'POSITION'
    if (facing !== undefined) state.facing = facing
  }

  private prepareKick(): void {
    const team = this.teamForKick(this.kicks.length)
    const opponent = this.teams.find((t) => t.id !== team.id)!
    const order = this.order[team.id]
    const kickerId = order[this.taken[team.id] % order.length]
    const keeperId = opponent.players.find((p) => p.position === 'GK')!.id
    const spot = PITCH.penaltySpots.right

    for (const state of this.players) {
      const home = this.home.get(state.playerId)!
      this.moveTo(state, home, state.teamId === this.teams[0].id ? 0 : Math.PI)
    }
    const kicker = this.statePlayer(kickerId)
    const keeper = this.statePlayer(keeperId)
    this.moveTo(kicker, { x: spot.x - KICKER_OFFSET, y: spot.y }, 0)
    this.moveTo(keeper, { x: FIELD_LENGTH - KEEPER_LINE_OFFSET, y: spot.y }, Math.PI)
    Object.assign(this.ball, {
      x: spot.x,
      y: spot.y,
      vx: 0,
      vy: 0,
      mode: 'LOOSE',
      ownerPlayerId: undefined,
      lastTouchPlayerId: kickerId,
      lastTouchTeamId: team.id,
      targetX: undefined,
      targetY: undefined,
    })
    this.current = { ...this.planKick(team.id, kickerId, keeperId) }
    this.stage = 'SETUP'
    this.stageSeconds = 0
  }

  /** Decides the whole kick up front from attributes; the animation then just plays it out. */
  private planKick(teamId: string, kickerId: string, keeperId: string): KickInFlight {
    const kicker = this.definitions.get(kickerId)!.attributes
    const keeper = this.definitions.get(keeperId)!.attributes
    const spot = PITCH.penaltySpots.right
    const centreY = (PITCH.goalMouth.yMin + PITCH.goalMouth.yMax) / 2
    const half = (PITCH.goalMouth.yMax - PITCH.goalMouth.yMin) / 2

    const aimSide = this.random() < 0.5 ? -1 : 1
    const sigma = PENALTIES.baseSigma + (100 - kicker.accuracy) * PENALTIES.sigmaPerAccuracyPoint
    // Sum of uniforms approximates a normal distribution.
    const noise = (this.random() + this.random() + this.random() - 1.5) * 2
    const crossingY = centreY + aimSide * half * PENALTIES.cornerShare + noise * sigma
    const onTarget = Math.abs(crossingY - centreY) <= half

    const roll = this.random()
    const diveSide =
      roll < PENALTIES.centreDiveChance ? 0 : roll < 0.5 + PENALTIES.centreDiveChance / 2 ? -1 : 1
    const shotSide = Math.sign(crossingY - centreY)
    const guessed = diveSide === shotSide || (diveSide === 0 && Math.abs(crossingY - centreY) < 12)

    let outcome: PenaltyOutcome = 'SCORED'
    if (!onTarget) {
      outcome = 'MISSED'
    } else {
      const saveChance = guessed
        ? clamp(
            PENALTIES.guessedSideSaveChance +
              (keeper.defend - 80) * 0.006 -
              (kicker.shotPower - 75) * 0.005,
            0.25,
            0.85,
          )
        : PENALTIES.wrongSideSaveChance
      if (this.random() < saveChance) outcome = 'SAVED'
    }

    const speed = SHOOTING.speed * powerSpeedFactor(kicker.shotPower)
    const ballTo =
      outcome === 'SAVED'
        ? { x: FIELD_LENGTH - KEEPER_LINE_OFFSET - 4, y: crossingY }
        : outcome === 'MISSED'
          ? { x: FIELD_LENGTH + 30, y: crossingY }
          : { x: FIELD_LENGTH + 14, y: crossingY }
    const distance = Math.hypot(ballTo.x - spot.x, ballTo.y - spot.y)
    const keeperTo =
      outcome === 'SAVED'
        ? { x: FIELD_LENGTH - KEEPER_LINE_OFFSET, y: crossingY }
        : { x: FIELD_LENGTH - KEEPER_LINE_OFFSET, y: centreY + diveSide * half * 0.75 }

    return {
      kickerId,
      keeperId,
      teamId,
      outcome,
      ballFrom: { x: spot.x, y: spot.y },
      ballTo,
      keeperFrom: { x: FIELD_LENGTH - KEEPER_LINE_OFFSET, y: spot.y },
      keeperTo,
      flightSeconds: Math.max(PENALTIES.minDiveSeconds, distance / speed),
    }
  }

  private takeKick(): void {
    const kick = this.current!
    this.stage = 'FLIGHT'
    this.stageSeconds = 0
    this.ball.mode = 'SHOT'
    this.events.push({
      type: 'PENALTY_TAKEN',
      timeSeconds: this.now(),
      teamId: kick.teamId,
      playerId: kick.kickerId,
      otherPlayerId: kick.keeperId,
    })
    const kicker = this.statePlayer(kick.kickerId)
    this.moveTo(kicker, { x: PITCH.penaltySpots.right.x - 8, y: kicker.y }, 0)
  }

  private animate(): void {
    const kick = this.current!
    const t = Math.min(1, this.stageSeconds / kick.flightSeconds)
    this.ball.x = kick.ballFrom.x + (kick.ballTo.x - kick.ballFrom.x) * t
    this.ball.y = kick.ballFrom.y + (kick.ballTo.y - kick.ballFrom.y) * t
    const keeper = this.statePlayer(kick.keeperId)
    keeper.x = kick.keeperFrom.x + (kick.keeperTo.x - kick.keeperFrom.x) * t
    keeper.y = kick.keeperFrom.y + (kick.keeperTo.y - kick.keeperFrom.y) * t
  }

  private resolveKick(): void {
    const kick = this.current!
    this.animate()
    this.ball.mode = kick.outcome === 'SCORED' ? 'GOAL' : 'LOOSE'
    const type =
      kick.outcome === 'SCORED'
        ? 'PENALTY_SCORED'
        : kick.outcome === 'SAVED'
          ? 'PENALTY_SAVED'
          : 'PENALTY_MISSED'
    this.events.push({
      type,
      timeSeconds: this.now(),
      teamId: kick.teamId,
      playerId: kick.kickerId,
      otherPlayerId: kick.keeperId,
    })
    this.kicks.push({ teamId: kick.teamId, playerId: kick.kickerId, outcome: kick.outcome })
    this.taken[kick.teamId]++
    if (kick.outcome === 'SCORED') this.scored[kick.teamId]++
    this.winnerTeamId = this.decidedWinner()
    this.stage = 'RESULT'
    this.stageSeconds = 0
  }

  /** Winner once the result is certain: early in the first five rounds, then after equal kicks. */
  private decidedWinner(): string | undefined {
    const [a, b] = this.teams
    const side = shootoutDecision(
      { taken: this.taken[a.id], scored: this.scored[a.id] },
      { taken: this.taken[b.id], scored: this.scored[b.id] },
    )
    return side === 'A' ? a.id : side === 'B' ? b.id : undefined
  }
}

export interface ShootoutTally {
  taken: number
  scored: number
}

/** Early finish within the first five kicks each; afterwards sudden death, decided on equal kicks. */
export function shootoutDecision(
  a: ShootoutTally,
  b: ShootoutTally,
  kicksPerTeam: number = PENALTIES.kicksPerTeam,
): 'A' | 'B' | undefined {
  const left = (t: ShootoutTally) => Math.max(0, kicksPerTeam - t.taken)
  const diff = a.scored - b.scored
  if (Math.max(a.taken, b.taken) <= kicksPerTeam) {
    if (diff > left(b)) return 'A'
    if (-diff > left(a)) return 'B'
    return undefined
  }
  if (a.taken !== b.taken || diff === 0) return undefined
  return diff > 0 ? 'A' : 'B'
}

/** Best strikers first (accuracy and shot power); the goalkeeper takes the last kick. */
function kickOrder(team: TeamDefinition): string[] {
  const skill = (p: TeamDefinition['players'][number]) =>
    p.attributes.accuracy + p.attributes.shotPower
  const outfield = team.players
    .filter((p) => p.position !== 'GK')
    .sort((x, y) => skill(y) - skill(x))
  const keepers = team.players.filter((p) => p.position === 'GK')
  return [...outfield, ...keepers].map((p) => p.id)
}
