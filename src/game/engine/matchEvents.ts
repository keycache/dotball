export type MatchEventType =
  | 'PASS_ATTEMPT'
  | 'PASS_COMPLETE'
  | 'PASS_INTERCEPTED'
  | 'PASS_FAILED'
  | 'SHOT'
  | 'SHOT_SAVED'
  | 'SHOT_MISSED'
  | 'SHOT_SCORED'
  | 'GOAL'
  | 'TACKLE_ATTEMPT'
  | 'TACKLE_WON'
  | 'PENALTY_TAKEN'
  | 'PENALTY_SCORED'
  | 'PENALTY_SAVED'
  | 'PENALTY_MISSED'

export interface MatchEvent {
  type: MatchEventType
  timeSeconds: number
  /** Team of the passer or shooter; for GOAL, the team that scored. */
  teamId: string
  /** Passer, shooter, or scorer (last player to touch the ball for GOAL). */
  playerId: string
  /** Receiver or interceptor for passes, or the goalkeeper for SHOT_SAVED. */
  otherPlayerId?: string
  /** SHOT only: whether the path crosses the goal line between the posts. */
  onTarget?: boolean
  /** SHOT only: where the shot was taken. x = 0 at the attacked goal line, 1 at the shooter's own; y = 0..1 across. */
  x?: number
  y?: number
}

export interface PassStats {
  attempts: number
  completed: number
  intercepted: number
  failed: number
}

export interface ShotStats {
  shots: number
  onTarget: number
  saved: number
  missed: number
  scored: number
}

const countOf = (events: readonly MatchEvent[], teamId: string, type: MatchEventType) =>
  events.filter((e) => e.teamId === teamId && e.type === type).length

/** Derived purely from events so statistics always reconcile with what happened. */
export function computePassStats(events: readonly MatchEvent[], teamId: string): PassStats {
  return {
    attempts: countOf(events, teamId, 'PASS_ATTEMPT'),
    completed: countOf(events, teamId, 'PASS_COMPLETE'),
    intercepted: countOf(events, teamId, 'PASS_INTERCEPTED'),
    failed: countOf(events, teamId, 'PASS_FAILED'),
  }
}

export function computeShotStats(events: readonly MatchEvent[], teamId: string): ShotStats {
  return {
    shots: countOf(events, teamId, 'SHOT'),
    onTarget: events.filter((e) => e.teamId === teamId && e.type === 'SHOT' && e.onTarget).length,
    saved: countOf(events, teamId, 'SHOT_SAVED'),
    missed: countOf(events, teamId, 'SHOT_MISSED'),
    scored: countOf(events, teamId, 'SHOT_SCORED'),
  }
}

/** Score derived from GOAL events: exactly one event per goal. */
export function computeScore(events: readonly MatchEvent[], teamId: string): number {
  return countOf(events, teamId, 'GOAL')
}

/** Penalty shootout tally; shootout kicks are never counted as match goals or shots. */
export function computeShootoutScore(events: readonly MatchEvent[], teamId: string): number {
  return countOf(events, teamId, 'PENALTY_SCORED')
}

export interface TackleStats {
  attempted: number
  successful: number
}

export interface TeamStats {
  goals: number
  possessionPercent: number
  shots: number
  shotsOnTarget: number
  passAttempts: number
  passesCompleted: number
  tackles: TackleStats
  interceptions: number
  /** Saves made by this team's goalkeeper. */
  saves: number
}

/** Controlled-ball seconds per team to percentages; 0 for both until anyone has the ball. */
export function possessionPercentages(
  seconds: Readonly<Record<string, number>>,
  teamIds: readonly [string, string],
): [number, number] {
  const total = (seconds[teamIds[0]] ?? 0) + (seconds[teamIds[1]] ?? 0)
  if (total <= 0) return [0, 0]
  const first = Math.round(((seconds[teamIds[0]] ?? 0) / total) * 100)
  return [first, 100 - first]
}

export function computeTeamStats(
  events: readonly MatchEvent[],
  teamId: string,
  opponentId: string,
  possessionPercent: number,
): TeamStats {
  const pass = computePassStats(events, teamId)
  const shot = computeShotStats(events, teamId)
  return {
    goals: computeScore(events, teamId),
    possessionPercent,
    shots: shot.shots,
    shotsOnTarget: shot.onTarget,
    passAttempts: pass.attempts,
    passesCompleted: pass.completed,
    tackles: {
      attempted: countOf(events, teamId, 'TACKLE_ATTEMPT'),
      successful: countOf(events, teamId, 'TACKLE_WON'),
    },
    // Interceptions are credited to the team that took the ball, i.e. the passer's opponent.
    interceptions: countOf(events, opponentId, 'PASS_INTERCEPTED'),
    saves: countOf(events, opponentId, 'SHOT_SAVED'),
  }
}
