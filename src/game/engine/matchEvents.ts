export type MatchEventType = 'PASS_ATTEMPT' | 'PASS_COMPLETE' | 'PASS_INTERCEPTED' | 'PASS_FAILED'

export interface MatchEvent {
  type: MatchEventType
  timeSeconds: number
  /** Team of the passer. */
  teamId: string
  playerId: string
  /** Receiver, or the interceptor for PASS_INTERCEPTED. */
  otherPlayerId?: string
}

export interface PassStats {
  attempts: number
  completed: number
  intercepted: number
  failed: number
}

/** Derived purely from events so statistics always reconcile with what happened. */
export function computePassStats(events: readonly MatchEvent[], teamId: string): PassStats {
  const mine = events.filter((e) => e.teamId === teamId)
  const count = (type: MatchEventType) => mine.filter((e) => e.type === type).length
  return {
    attempts: count('PASS_ATTEMPT'),
    completed: count('PASS_COMPLETE'),
    intercepted: count('PASS_INTERCEPTED'),
    failed: count('PASS_FAILED'),
  }
}
