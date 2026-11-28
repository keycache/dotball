import { describe, expect, it } from 'vitest'
import { ALL_TEAMS } from '../data/loadTeams'
import { createRandom } from '../game/engine/random'
import { simulateMatch } from './simulateMatch'
import {
  bracketPosition,
  createTournament,
  drawGroups,
  groupFixtures,
  groupTable,
  nextFixture,
  recordResult,
  teamStrength,
  topScorers,
  type MatchResult,
  type Tournament,
} from './tournament'

const byId = new Map(ALL_TEAMS.map((t) => [t.id, t]))
const result = (a: number, b: number, winnerId?: string): MatchResult => ({
  score: [a, b],
  wentToExtraTime: false,
  winnerId,
  events: [],
})

describe('draw and schedule', () => {
  it('puts one of the four strongest teams in each group', () => {
    const top = [...ALL_TEAMS].sort((a, b) => teamStrength(b) - teamStrength(a)).slice(0, 4)
    for (let seed = 1; seed <= 20; seed++) {
      const groups = drawGroups(ALL_TEAMS, createRandom(seed))
      expect(groups.flat().sort()).toEqual(ALL_TEAMS.map((t) => t.id).sort())
      for (const group of groups) {
        expect(group.filter((id) => top.some((t) => t.id === id))).toHaveLength(1)
      }
    }
  })

  it('creates 6 matches per group where every pair meets once', () => {
    const fixtures = groupFixtures('A', ['w', 'x', 'y', 'z'])
    expect(fixtures).toHaveLength(6)
    const pairs = new Set(fixtures.map((f) => [...f.teamIds].sort().join('-')))
    expect(pairs.size).toBe(6)
    expect(createTournament(ALL_TEAMS, createRandom(1)).fixtures).toHaveLength(24)
  })
})

describe('group table', () => {
  it('orders by points, goal difference, goals for, then the fixed random key', () => {
    let t = createTournament(ALL_TEAMS, createRandom(2))
    const [w, x, y, z] = t.groups[0].teamIds
    const scores: Record<string, [number, number]> = {
      [`${w}-${x}`]: [2, 0],
      [`${y}-${z}`]: [1, 0],
      [`${w}-${y}`]: [0, 1],
      [`${x}-${z}`]: [3, 0],
      [`${w}-${z}`]: [1, 0],
      [`${x}-${y}`]: [0, 0],
    }
    for (const f of t.fixtures.filter((f) => f.group === 'A')) {
      const [ga, gb] = scores[`${f.teamIds[0]}-${f.teamIds[1]}`]
      t = recordResult(
        t,
        f.id,
        result(ga, gb, ga === gb ? undefined : ga > gb ? f.teamIds[0] : f.teamIds[1]),
      )
    }
    const table = groupTable(t, 'A')
    // y: 7 pts; w: 6 pts, GD +2; x: 4 pts; z: 0 pts
    expect(table.map((r) => r.teamId)).toEqual([y, w, x, z])
    expect(table[0].points).toBe(7)
    const again = groupTable(t, 'A')
    expect(again).toEqual(table)
  })

  it('uses the stable random key when everything else is level', () => {
    let t = createTournament(ALL_TEAMS, createRandom(3))
    for (const f of t.fixtures.filter((f) => f.group === 'B'))
      t = recordResult(t, f.id, result(1, 1))
    const order = groupTable(t, 'B').map((r) => r.teamId)
    const expected = [...t.groups[1].teamIds].sort((p, q) => t.tiebreak[q] - t.tiebreak[p])
    expect(order).toEqual(expected)
  })
})

function playAll(seed: number): Tournament {
  const random = createRandom(seed)
  let t = createTournament(ALL_TEAMS, random)
  for (let f = nextFixture(t); f; f = nextFixture(t)) {
    // Fast headless results: first-listed team wins group matches 1-0; knockouts favour the first.
    t = recordResult(t, f.id, result(1, 0, f.teamIds[0]))
  }
  return t
}

describe('bracket', () => {
  it('describes where a knockout match sits in the bracket', () => {
    const t = playAll(4)
    const label = (id: string) => bracketPosition(t.fixtures.find((f) => f.id === id)!)
    expect(label('QF-1')).toMatch(/Quarter-final 1 of 4.*QF-2/)
    expect(label('QF-4')).toMatch(/QF-3/)
    expect(label('SF-2')).toMatch(/Semi-final 2 of 2/)
    expect(label('FINAL')).toMatch(/champion/)
    expect(label('A-1-1')).toBeUndefined()
  })

  it('pairs group winners and runners-up and advances through to a champion', () => {
    const t = playAll(4)
    expect(t.fixtures).toHaveLength(31)
    const place = (g: string, i: number) => groupTable(t, g)[i].teamId
    const qf = t.fixtures.filter((f) => f.stage === 'QUARTER_FINAL')
    expect(qf.map((f) => f.teamIds)).toEqual([
      [place('A', 0), place('B', 1)],
      [place('C', 0), place('D', 1)],
      [place('B', 0), place('A', 1)],
      [place('D', 0), place('C', 1)],
    ])
    const sf = t.fixtures.filter((f) => f.stage === 'SEMI_FINAL')
    expect(sf.map((f) => f.teamIds)).toEqual([
      [qf[0].teamIds[0], qf[1].teamIds[0]],
      [qf[2].teamIds[0], qf[3].teamIds[0]],
    ])
    const final = t.fixtures.find((f) => f.stage === 'FINAL')!
    expect(t.championId).toBe(final.teamIds[0])
  })

  it('creates a round only once the previous one is complete, and rejects knockout draws', () => {
    let t = createTournament(ALL_TEAMS, createRandom(5))
    const groupMatches = t.fixtures.slice()
    for (const f of groupMatches.slice(0, -1)) t = recordResult(t, f.id, result(1, 0, f.teamIds[0]))
    expect(t.fixtures).toHaveLength(24)
    t = recordResult(t, groupMatches[23].id, result(1, 0, groupMatches[23].teamIds[0]))
    expect(t.fixtures).toHaveLength(28)
    expect(() => recordResult(t, 'QF-1', result(1, 1))).toThrow()
  })
})

describe('topScorers', () => {
  it('counts goals per player across matches, best first', () => {
    let t = createTournament(ALL_TEAMS, createRandom(3))
    const [f1, f2] = t.fixtures
    const goal = (teamId: string, playerId: string) => ({
      type: 'GOAL' as const,
      timeSeconds: 1,
      teamId,
      playerId,
    })
    t = recordResult(t, f1.id, {
      ...result(2, 0, f1.teamIds[0]),
      events: [goal(f1.teamIds[0], 'p-a'), goal(f1.teamIds[0], 'p-b')],
    })
    t = recordResult(t, f2.id, {
      ...result(1, 0, f2.teamIds[0]),
      events: [goal(f2.teamIds[0], 'p-b')],
    })
    expect(topScorers(t, 5)).toEqual([
      { playerId: 'p-b', teamId: f1.teamIds[0], goals: 2 },
      { playerId: 'p-a', teamId: f1.teamIds[0], goals: 1 },
    ])
    expect(topScorers(t, 1)).toHaveLength(1)
  })
})

describe('simulateMatch', () => {
  it('returns a decisive result for knockouts and may draw in groups', () => {
    const teams = [byId.get('arg')!, byId.get('esp')!] as const
    const knockout = simulateMatch(teams, 'QUARTER_FINAL', 5, createRandom(7))
    expect(knockout.winnerId).toBeDefined()
    expect(knockout.events.length).toBeGreaterThan(0)
    const group = simulateMatch(teams, 'GROUP', 5, createRandom(7))
    expect(group.shootout).toBeUndefined()
    expect(group.wentToExtraTime).toBe(false)
  })
})
