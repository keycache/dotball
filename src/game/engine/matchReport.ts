import type { PlayerDefinition, TeamDefinition } from '../models/types'
import type { MatchEvent } from './matchEvents'

export interface PlayerMatchStats {
  playerId: string
  name: string
  teamId: string
  rating: number
  /** Mean of the player's five attributes. */
  attributeAverage: number
  goals: number
  shots: number
  shotsOnTarget: number
  passesCompleted: number
  passAttempts: number
  tacklesWon: number
  interceptions: number
  saves: number
  /** Event-based score, roughly 0..10, comparable with the attribute average / 10. */
  performance: number
}

const count = (events: readonly MatchEvent[], type: MatchEvent['type'], playerId: string) =>
  events.filter((e) => e.type === type && e.playerId === playerId).length

const countOther = (events: readonly MatchEvent[], type: MatchEvent['type'], playerId: string) =>
  events.filter((e) => e.type === type && e.otherPlayerId === playerId).length

function performanceScore(s: Omit<PlayerMatchStats, 'performance'>): number {
  const raw =
    5 +
    s.goals * 1.5 +
    s.shotsOnTarget * 0.3 +
    s.passesCompleted * 0.08 -
    (s.passAttempts - s.passesCompleted) * 0.05 +
    s.tacklesWon * 0.4 +
    s.interceptions * 0.4 +
    s.saves * 0.5
  return Math.round(Math.min(10, Math.max(1, raw)) * 10) / 10
}

/** Per-player statistics for both starting XIs, derived entirely from the event log. */
export function computePlayerStats(
  events: readonly MatchEvent[],
  teams: readonly TeamDefinition[],
): PlayerMatchStats[] {
  return teams.flatMap((team) =>
    team.players.map((player: PlayerDefinition) => {
      const attrs = Object.values(player.attributes)
      const base = {
        playerId: player.id,
        name: player.name,
        teamId: team.id,
        rating: player.rating,
        attributeAverage: Math.round(attrs.reduce((a, b) => a + b, 0) / attrs.length),
        goals: count(events, 'GOAL', player.id),
        shots: count(events, 'SHOT', player.id),
        shotsOnTarget: events.filter(
          (e) => e.type === 'SHOT' && e.playerId === player.id && e.onTarget,
        ).length,
        passesCompleted: count(events, 'PASS_COMPLETE', player.id),
        passAttempts: count(events, 'PASS_ATTEMPT', player.id),
        tacklesWon: count(events, 'TACKLE_WON', player.id),
        interceptions: countOther(events, 'PASS_INTERCEPTED', player.id),
        saves: countOther(events, 'SHOT_SAVED', player.id),
      }
      return { ...base, performance: performanceScore(base) }
    }),
  )
}

/** Players with the most goals (at least one), ties kept together. */
export function topScorers(stats: readonly PlayerMatchStats[]): PlayerMatchStats[] {
  const best = Math.max(0, ...stats.map((s) => s.goals))
  return best === 0 ? [] : stats.filter((s) => s.goals === best)
}

/** Highest performance score; ties go to more goals, then the higher rated player. */
export function playerOfTheMatch(stats: readonly PlayerMatchStats[]): PlayerMatchStats | undefined {
  return [...stats].sort(
    (a, b) => b.performance - a.performance || b.goals - a.goals || b.rating - a.rating,
  )[0]
}

export function passAccuracyPercent(events: readonly MatchEvent[], teamId: string): number {
  const attempts = events.filter((e) => e.teamId === teamId && e.type === 'PASS_ATTEMPT').length
  const completed = events.filter((e) => e.teamId === teamId && e.type === 'PASS_COMPLETE').length
  return attempts === 0 ? 0 : Math.round((completed / attempts) * 100)
}

export type ShotOutcome = 'GOAL' | 'SAVED' | 'MISSED'

export interface ShotPoint {
  teamId: string
  playerId: string
  x: number
  y: number
  outcome: ShotOutcome
}

const OUTCOMES: Partial<Record<MatchEvent['type'], ShotOutcome>> = {
  SHOT_SCORED: 'GOAL',
  SHOT_SAVED: 'SAVED',
  SHOT_MISSED: 'MISSED',
}

/** Pairs each SHOT with the next outcome event from the same team; unresolved shots count as missed. */
export function buildShotMap(events: readonly MatchEvent[]): ShotPoint[] {
  const points: ShotPoint[] = []
  events.forEach((event, i) => {
    if (event.type !== 'SHOT' || event.x === undefined || event.y === undefined) return
    const resolution = events
      .slice(i + 1)
      .find((e) => e.teamId === event.teamId && OUTCOMES[e.type] !== undefined)
    const outcome = (resolution && OUTCOMES[resolution.type]) ?? 'MISSED'
    points.push({ teamId: event.teamId, playerId: event.playerId, x: event.x, y: event.y, outcome })
  })
  return points
}

/** Possession share of the first team per bucket, as percentages (0 when nobody had the ball). */
export function possessionTimeline(
  buckets: readonly Record<string, number>[],
  teamIds: readonly [string, string],
): { startSeconds: number; first: number; second: number }[] {
  return buckets.map((bucket, i) => {
    const a = bucket[teamIds[0]] ?? 0
    const b = bucket[teamIds[1]] ?? 0
    const total = a + b
    const first = total === 0 ? 0 : Math.round((a / total) * 100)
    return { startSeconds: i * 5, first, second: total === 0 ? 0 : 100 - first }
  })
}
