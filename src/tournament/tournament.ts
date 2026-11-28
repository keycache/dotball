import type { TeamDefinition } from '../game/models/types'
import type { MatchEvent } from '../game/engine/matchEvents'
import type { Random } from '../game/engine/random'

export type Stage = 'GROUP' | 'QUARTER_FINAL' | 'SEMI_FINAL' | 'FINAL'

export const GROUP_NAMES = ['A', 'B', 'C', 'D'] as const
export const DEFAULT_TOURNAMENT_HALF_SECONDS = 90

export interface MatchResult {
  /** Goals after normal time and extra time. */
  score: [number, number]
  wentToExtraTime: boolean
  /** Shootout tally, present only when a shootout was played. */
  shootout?: [number, number]
  /** Absent only for a drawn group match. */
  winnerId?: string
  events: MatchEvent[]
  /** Seconds of controlled-ball time per 5-second bucket, [first team, second team]. */
  possession?: [number, number][]
}

export interface Fixture {
  id: string
  stage: Stage
  group?: string
  /** Match-day within a group, from 1. */
  round?: number
  teamIds: [string, string]
  result?: MatchResult
}

export interface Tournament {
  id: string
  halfDurationSeconds: number
  groups: { name: string; teamIds: string[] }[]
  fixtures: Fixture[]
  /** Fixed random key per team, so the last tie-break is stable across recalculation. */
  tiebreak: Record<string, number>
  championId?: string
  /** When the final was played (ms since epoch); set as the tournament moves to history. */
  completedAt?: number
}

export interface TableRow {
  teamId: string
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  goalDifference: number
  points: number
}

/** Average overall rating of the default XI. */
export function teamStrength(team: TeamDefinition): number {
  return team.players.reduce((sum, p) => sum + p.rating, 0) / team.players.length
}

function shuffle<T>(items: readonly T[], random: Random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** The 4 strongest teams go one per group (shuffled across groups); the rest are drawn randomly. */
export function drawGroups(teams: readonly TeamDefinition[], random: Random): string[][] {
  if (teams.length !== 16) throw new Error('A tournament needs exactly 16 teams')
  const ranked = [...teams].sort((a, b) => teamStrength(b) - teamStrength(a))
  const seeds = shuffle(ranked.slice(0, 4), random)
  const others = shuffle(ranked.slice(4), random)
  return GROUP_NAMES.map((_, g) => [
    seeds[g].id,
    ...others.slice(g * 3, g * 3 + 3).map((t) => t.id),
  ])
}

/** Single round robin for 4 teams: 3 match days of 2 matches. */
export function groupFixtures(group: string, teamIds: readonly string[]): Fixture[] {
  const days: [number, number][][] = [
    [
      [0, 1],
      [2, 3],
    ],
    [
      [0, 2],
      [1, 3],
    ],
    [
      [0, 3],
      [1, 2],
    ],
  ]
  return days.flatMap((pairs, d) =>
    pairs.map(([a, b], i) => ({
      id: `${group}-${d + 1}-${i + 1}`,
      stage: 'GROUP' as const,
      group,
      round: d + 1,
      teamIds: [teamIds[a], teamIds[b]] as [string, string],
    })),
  )
}

export function createTournament(
  teams: readonly TeamDefinition[],
  random: Random,
  halfDurationSeconds: number = DEFAULT_TOURNAMENT_HALF_SECONDS,
): Tournament {
  const drawn = drawGroups(teams, random)
  const groups = GROUP_NAMES.map((name, i) => ({ name, teamIds: drawn[i] }))
  return {
    id: `t-${Math.floor(random() * 2 ** 31).toString(36)}`,
    halfDurationSeconds,
    groups,
    fixtures: groups.flatMap((g) => groupFixtures(g.name, g.teamIds)),
    tiebreak: Object.fromEntries(teams.map((t) => [t.id, random()])),
  }
}

export function groupTable(tournament: Tournament, groupName: string): TableRow[] {
  const group = tournament.groups.find((g) => g.name === groupName)
  if (!group) throw new Error(`Unknown group ${groupName}`)
  const rows = new Map<string, TableRow>(
    group.teamIds.map((teamId) => [
      teamId,
      {
        teamId,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
      },
    ]),
  )
  for (const f of tournament.fixtures) {
    if (f.group !== groupName || !f.result) continue
    const [a, b] = f.teamIds
    const [ga, gb] = f.result.score
    for (const [id, gf, against] of [
      [a, ga, gb],
      [b, gb, ga],
    ] as const) {
      const row = rows.get(id)!
      row.played++
      row.goalsFor += gf
      row.goalsAgainst += against
      if (gf > against) {
        row.won++
        row.points += 3
      } else if (gf === against) {
        row.drawn++
        row.points += 1
      } else {
        row.lost++
      }
      row.goalDifference = row.goalsFor - row.goalsAgainst
    }
  }
  return [...rows.values()].sort(
    (x, y) =>
      y.points - x.points ||
      y.goalDifference - x.goalDifference ||
      y.goalsFor - x.goalsFor ||
      tournament.tiebreak[y.teamId] - tournament.tiebreak[x.teamId],
  )
}

function stageFixtures(tournament: Tournament, stage: Stage): Fixture[] {
  return tournament.fixtures.filter((f) => f.stage === stage)
}

const isComplete = (fixtures: Fixture[]) => fixtures.length > 0 && fixtures.every((f) => f.result)

/** Quarter-finals: 1A v 2B, 1C v 2D, 1B v 2A, 1D v 2C. */
function quarterFinals(tournament: Tournament): Fixture[] {
  const place = (group: string, index: number) => groupTable(tournament, group)[index].teamId
  const pairs: [[string, number], [string, number]][] = [
    [
      ['A', 0],
      ['B', 1],
    ],
    [
      ['C', 0],
      ['D', 1],
    ],
    [
      ['B', 0],
      ['A', 1],
    ],
    [
      ['D', 0],
      ['C', 1],
    ],
  ]
  return pairs.map(([x, y], i) => ({
    id: `QF-${i + 1}`,
    stage: 'QUARTER_FINAL' as const,
    teamIds: [place(...x), place(...y)] as [string, string],
  }))
}

/** Adds the next knockout round once every match of the previous stage has a result. */
function advance(tournament: Tournament): Tournament {
  const { fixtures } = tournament
  const qf = stageFixtures(tournament, 'QUARTER_FINAL')
  const sf = stageFixtures(tournament, 'SEMI_FINAL')
  const final = stageFixtures(tournament, 'FINAL')
  const winner = (f: Fixture) => f.result!.winnerId!

  if (qf.length === 0 && isComplete(stageFixtures(tournament, 'GROUP'))) {
    return { ...tournament, fixtures: [...fixtures, ...quarterFinals(tournament)] }
  }
  if (sf.length === 0 && isComplete(qf)) {
    const semi = (i: number, j: number, id: string): Fixture => ({
      id,
      stage: 'SEMI_FINAL',
      teamIds: [winner(qf[i]), winner(qf[j])],
    })
    return { ...tournament, fixtures: [...fixtures, semi(0, 1, 'SF-1'), semi(2, 3, 'SF-2')] }
  }
  if (final.length === 0 && isComplete(sf)) {
    const match: Fixture = { id: 'FINAL', stage: 'FINAL', teamIds: [winner(sf[0]), winner(sf[1])] }
    return { ...tournament, fixtures: [...fixtures, match] }
  }
  if (isComplete(final)) return { ...tournament, championId: winner(final[0]) }
  return tournament
}

/** Stores a result and returns the updated tournament, creating the next round when it is due. */
export function recordResult(
  tournament: Tournament,
  fixtureId: string,
  result: MatchResult,
): Tournament {
  const fixture = tournament.fixtures.find((f) => f.id === fixtureId)
  if (!fixture) throw new Error(`Unknown fixture ${fixtureId}`)
  if (fixture.result) throw new Error(`Fixture ${fixtureId} already has a result`)
  if (fixture.stage !== 'GROUP' && !result.winnerId) {
    throw new Error('A knockout match needs a winner')
  }
  const fixtures = tournament.fixtures.map((f) => (f.id === fixtureId ? { ...f, result } : f))
  return advance({ ...tournament, fixtures })
}

/** First fixture still to be played, in schedule order. */
export function nextFixture(tournament: Tournament): Fixture | undefined {
  return tournament.fixtures.find((f) => !f.result)
}

const STAGE_LABELS: Record<Exclude<Stage, 'GROUP'>, string> = {
  QUARTER_FINAL: 'Quarter-final',
  SEMI_FINAL: 'Semi-final',
  FINAL: 'Final',
}

/** "Group B, Matchday 2", "Quarter-final", ... */
export function fixtureLabel(fixture: Fixture): string {
  return fixture.stage === 'GROUP'
    ? `Group ${fixture.group}, Matchday ${fixture.round}`
    : STAGE_LABELS[fixture.stage]
}

/** Unplayed fixtures of the same match day (group) or stage (knockout) as the next fixture. */
export function nextRoundFixtures(tournament: Tournament): Fixture[] {
  const next = nextFixture(tournament)
  if (!next) return []
  return tournament.fixtures.filter(
    (f) =>
      !f.result && f.stage === next.stage && (next.stage !== 'GROUP' || f.round === next.round),
  )
}

/** Where a knockout match sits in the bracket, e.g. "Quarter-final 2 of 4 · winner plays QF-1 winner". */
export function bracketPosition(fixture: Fixture): string | undefined {
  const n = Number(fixture.id.split('-')[1])
  switch (fixture.stage) {
    case 'QUARTER_FINAL':
      return `Quarter-final ${n} of 4 · the winner meets the winner of QF-${n % 2 === 1 ? n + 1 : n - 1} in the semi-final`
    case 'SEMI_FINAL':
      return `Semi-final ${n} of 2 · the winner reaches the final`
    case 'FINAL':
      return 'The winner is the tournament champion'
    default:
      return undefined
  }
}

/** "2 – 1", with "(pens 4–3)" or "(a.e.t.)" when the match needed more than normal time. */
export function describeScore(result: MatchResult): string {
  const note = scoreNote(result)
  return `${result.score[0]} – ${result.score[1]}${note ? ` (${note})` : ''}`
}

/** "pens 4–3" or "a.e.t." when the match needed more than normal time, otherwise undefined. */
export function scoreNote(result: MatchResult): string | undefined {
  if (result.shootout) return `pens ${result.shootout[0]}–${result.shootout[1]}`
  return result.wentToExtraTime ? 'a.e.t.' : undefined
}

export interface TopScorer {
  playerId: string
  teamId: string
  goals: number
}

/** Goals per player across all played matches (shootout penalties excluded), best first. */
export function topScorers(tournament: Tournament, limit = 5): TopScorer[] {
  const goals = new Map<string, TopScorer>()
  for (const fixture of tournament.fixtures) {
    for (const event of fixture.result?.events ?? []) {
      if (event.type !== 'GOAL') continue
      const entry = goals.get(event.playerId) ?? {
        playerId: event.playerId,
        teamId: event.teamId,
        goals: 0,
      }
      entry.goals++
      goals.set(event.playerId, entry)
    }
  }
  return [...goals.values()]
    .sort((a, b) => b.goals - a.goals || a.playerId.localeCompare(b.playerId))
    .slice(0, limit)
}
