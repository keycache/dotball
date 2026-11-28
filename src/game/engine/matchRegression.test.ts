import { describe, expect, it } from 'vitest'
import spainData from '../../data/teams/spain.json'
import { buildTeam, FORMATIONS, TEAMS } from '../../data/loadTeams'
import { FIELD_LENGTH, FIELD_WIDTH } from '../models/types'
import { buildEventLog } from './eventLog'
import { createRandom } from './random'
import { Simulation } from './Simulation'

/** Fixed seeds keep these scenarios reproducible. */
const SEEDS = [1, 2, 3, 7, 11, 42]
const HALF_SECONDS = 20

function playFullMatch(seed: number, teams = TEAMS): Simulation {
  const sim = new Simulation(teams, 1, createRandom(seed), {
    halfDurationSeconds: HALF_SECONDS,
    startInPreMatch: true,
  })
  sim.start()
  let guard = 0
  while (sim.phase !== 'FULL_TIME' && guard++ < 60 * 200) {
    if (sim.phase === 'HALF_TIME') sim.startSecondHalf()
    sim.step()
  }
  return sim
}

describe('complete matches', () => {
  it.each(SEEDS)(
    'seed %i runs from kickoff to full-time without drift or invalid state',
    (seed) => {
      const sim = playFullMatch(seed)
      expect(sim.phase).toBe('FULL_TIME')
      // Time only advances during live play, so it lands within one step of the configured length.
      expect(sim.elapsedSeconds).toBeGreaterThanOrEqual(HALF_SECONDS * 2 - 1e-6)
      expect(sim.elapsedSeconds).toBeLessThan(HALF_SECONDS * 2 + 0.1)

      for (const p of sim.players) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true)
        expect(p.x).toBeGreaterThanOrEqual(-1)
        expect(p.x).toBeLessThanOrEqual(FIELD_LENGTH + 1)
        expect(p.y).toBeGreaterThanOrEqual(-1)
        expect(p.y).toBeLessThanOrEqual(FIELD_WIDTH + 1)
      }
    },
  )

  it.each(SEEDS)('seed %i counts each goal once and never goes backwards in time', (seed) => {
    const sim = playFullMatch(seed)
    const goals = sim.events.filter((e) => e.type === 'GOAL')
    expect(sim.score(TEAMS[0].id) + sim.score(TEAMS[1].id)).toBe(goals.length)
    const scored = sim.events.filter((e) => e.type === 'SHOT_SCORED').length
    expect(scored).toBeLessThanOrEqual(goals.length)
    const times = sim.events.map((e) => e.timeSeconds)
    expect(times).toEqual([...times].sort((a, b) => a - b))
  })

  it('is deterministic for a given seed', () => {
    const a = playFullMatch(5)
    const b = playFullMatch(5)
    expect(a.events).toEqual(b.events)
    expect(a.teamStats()).toEqual(b.teamStats())
  })

  it('stays finished: full-time is not restarted and the result is stable', () => {
    const sim = playFullMatch(3)
    const events = sim.events.length
    const elapsed = sim.elapsedSeconds
    for (let i = 0; i < 600; i++) sim.step()
    sim.start()
    sim.startSecondHalf()
    expect(sim.phase).toBe('FULL_TIME')
    expect(sim.events.length).toBe(events)
    expect(sim.elapsedSeconds).toBe(elapsed)
  })
})

describe('adding a team through data only', () => {
  it('runs a match with a new country built from a roster file and an existing formation', () => {
    const newTeam = buildTeam(
      {
        ...spainData,
        id: 'xyz',
        country: 'Newland',
        shortName: 'NEW',
        players: spainData.players.map((p) => ({ ...p, id: `xyz-${p.id}` })),
      },
      FORMATIONS,
    )
    const sim = playFullMatch(1, [TEAMS[0], newTeam])
    expect(sim.phase).toBe('FULL_TIME')
    expect(sim.teamStats()[1].possessionPercent).toBeGreaterThan(0)
  })
})

describe('match event log', () => {
  it('lists notable events newest first and skips routine passes', () => {
    const names: Record<string, string> = { a: 'Alpha', b: 'Beta' }
    const nameOf = (id?: string) => names[id ?? ''] ?? 'Unknown'
    const log = buildEventLog(
      [
        { type: 'PASS_COMPLETE', timeSeconds: 1, teamId: 't', playerId: 'a', otherPlayerId: 'b' },
        { type: 'SHOT', timeSeconds: 2, teamId: 't', playerId: 'a', onTarget: true },
        { type: 'GOAL', timeSeconds: 3, teamId: 't', playerId: 'a' },
      ],
      nameOf,
    )
    expect(log.map((e) => e.text)).toEqual(['GOAL! Alpha', 'Alpha shoots (on target)'])
    expect(buildEventLog([], nameOf)).toEqual([])
  })

  it('caps the number of entries', () => {
    const events = Array.from({ length: 20 }, (_, i) => ({
      type: 'GOAL' as const,
      timeSeconds: i,
      teamId: 't',
      playerId: 'a',
    }))
    expect(buildEventLog(events, () => 'x', 5)).toHaveLength(5)
  })
})
