import type { MatchEvent } from './matchEvents'

export interface EventLogEntry {
  key: string
  timeSeconds: number
  text: string
}

export function formatMatchTime(seconds: number): string {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** Events worth showing in the log; routine passes and failed tackles are left out. */
function describe(
  event: MatchEvent,
  nameOf: (id: string | undefined) => string,
): string | undefined {
  switch (event.type) {
    case 'GOAL':
      return `GOAL! ${nameOf(event.playerId)}`
    case 'SHOT':
      return `${nameOf(event.playerId)} shoots${event.onTarget ? ' (on target)' : ''}`
    case 'SHOT_SAVED':
      return `${nameOf(event.otherPlayerId)} saves from ${nameOf(event.playerId)}`
    case 'SHOT_MISSED':
      return `${nameOf(event.playerId)} misses the target`
    case 'TACKLE_WON':
      return `${nameOf(event.playerId)} wins the ball from ${nameOf(event.otherPlayerId)}`
    case 'PASS_INTERCEPTED':
      return `${nameOf(event.otherPlayerId)} intercepts ${nameOf(event.playerId)}'s pass`
    case 'PENALTY_SCORED':
      return `Penalty scored by ${nameOf(event.playerId)}`
    case 'PENALTY_SAVED':
      return `${nameOf(event.otherPlayerId)} saves ${nameOf(event.playerId)}'s penalty`
    case 'PENALTY_MISSED':
      return `${nameOf(event.playerId)} misses the penalty`
    default:
      return undefined
  }
}

/** Newest-first list of the most recent notable events. */
export function buildEventLog(
  events: readonly MatchEvent[],
  nameOf: (id: string | undefined) => string,
  limit = 8,
): EventLogEntry[] {
  const entries: EventLogEntry[] = []
  for (let i = events.length - 1; i >= 0 && entries.length < limit; i--) {
    const text = describe(events[i], nameOf)
    if (text) entries.push({ key: `${i}`, timeSeconds: events[i].timeSeconds, text })
  }
  return entries
}
