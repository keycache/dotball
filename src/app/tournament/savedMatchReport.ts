import { findTeam } from '../../data/loadTeams'
import { computeTeamStats, possessionPercentages } from '../../game/engine/matchEvents'
import { describeScore, fixtureLabel, type Fixture } from '../../tournament/tournament'
import type { MatchResult } from '../flow/FlowContext'

export interface SavedMatchReport {
  result: MatchResult
  banner: string
  detail: string
}

/** Rebuilds what the shared match report needs from a played tournament fixture. */
export function reportFromFixture(fixture: Fixture): SavedMatchReport | undefined {
  const saved = fixture.result
  if (!saved) return undefined
  const [a, b] = [findTeam(fixture.teamIds[0]), findTeam(fixture.teamIds[1])] as const
  const buckets = (saved.possession ?? []).map((pair) => ({ [a.id]: pair[0], [b.id]: pair[1] }))
  const totals = {
    [a.id]: buckets.reduce((sum, bucket) => sum + bucket[a.id], 0),
    [b.id]: buckets.reduce((sum, bucket) => sum + bucket[b.id], 0),
  }
  const [pa, pb] = possessionPercentages(totals, [a.id, b.id])
  return {
    result: {
      teams: [a, b],
      events: saved.events,
      stats: [
        computeTeamStats(saved.events, a.id, b.id, pa),
        computeTeamStats(saved.events, b.id, a.id, pb),
      ],
      possessionBuckets: buckets,
    },
    banner: saved.winnerId ? `${findTeam(saved.winnerId).country} WINS!` : 'Draw',
    detail: `${fixtureLabel(fixture)} · ${describeScore(saved)}`,
  }
}
