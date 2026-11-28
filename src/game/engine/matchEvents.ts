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
