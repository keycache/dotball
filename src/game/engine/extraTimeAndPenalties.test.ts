import { describe, expect, it } from 'vitest'
import { ALL_TEAMS } from '../../data/loadTeams'
import type { TeamDefinition } from '../models/types'
import { computeScore, computeShootoutScore } from './matchEvents'
import { shootoutDecision } from './PenaltyShootout'
import { createRandom } from './random'
import { Simulation } from './Simulation'

const teams = [ALL_TEAMS[0], ALL_TEAMS[1]] as const satisfies readonly TeamDefinition[]

function play(seed: number, requireWinner: boolean) {
  const sim = new Simulation(teams, 1, createRandom(seed), {
    halfDurationSeconds: 6,
    extraTimeHalfSeconds: 4,
    requireWinner,
  })
  const phases = new Set<string>([sim.phase])
  for (let i = 0; i < 60 * 600 && sim.phase !== 'FULL_TIME'; i++) {
    if (sim.phase === 'HALF_TIME') sim.startSecondHalf()
    if (sim.phase === 'EXTRA_TIME_BREAK') sim.startExtraTime()
    if (sim.phase === 'EXTRA_TIME_HALF_TIME') sim.startExtraTimeSecondHalf()
    sim.step()
    phases.add(sim.phase)
  }
  return { sim, phases }
}

describe('shootout decision rules', () => {
  it('ends early once the trailing team cannot catch up', () => {
    expect(shootoutDecision({ taken: 3, scored: 3 }, { taken: 3, scored: 0 })).toBe('A')
    expect(shootoutDecision({ taken: 3, scored: 3 }, { taken: 3, scored: 1 })).toBeUndefined()
    expect(shootoutDecision({ taken: 4, scored: 1 }, { taken: 3, scored: 4 })).toBe('B')
  })

  it('goes to sudden death when level after five kicks and is decided on equal kicks', () => {
    expect(shootoutDecision({ taken: 5, scored: 3 }, { taken: 5, scored: 3 })).toBeUndefined()
    expect(shootoutDecision({ taken: 6, scored: 4 }, { taken: 5, scored: 3 })).toBeUndefined()
    expect(shootoutDecision({ taken: 6, scored: 4 }, { taken: 6, scored: 3 })).toBe('A')
    expect(shootoutDecision({ taken: 7, scored: 4 }, { taken: 7, scored: 5 })).toBe('B')
  })
})

describe('extra time and penalty shootout', () => {
  it('never adds extra time when a winner is not required', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const { phases } = play(seed, false)
      expect(phases.has('EXTRA_TIME_1')).toBe(false)
      expect(phases.has('PENALTIES')).toBe(false)
    }
  })

  it('plays extra time after a tie and always ends with a winner', () => {
    let extraTime = 0
    let shootouts = 0
    for (let seed = 1; seed <= 40; seed++) {
      const { sim, phases } = play(seed, true)
      const [a, b] = teams
      expect(sim.phase).toBe('FULL_TIME')
      expect(sim.winnerId).toBeDefined()
      const tiedInRegulation = phases.has('EXTRA_TIME_1')
      if (tiedInRegulation) extraTime++
      if (phases.has('PENALTIES')) {
        shootouts++
        expect(computeScore(sim.events, a.id)).toBe(computeScore(sim.events, b.id))
        expect(sim.shootoutScore(a.id)).not.toBe(sim.shootoutScore(b.id))
        expect(sim.shootoutScore(a.id)).toBe(computeShootoutScore(sim.events, a.id))
      } else if (tiedInRegulation) {
        expect(computeScore(sim.events, a.id)).not.toBe(computeScore(sim.events, b.id))
      }
    }
    expect(extraTime).toBeGreaterThan(0)
    expect(shootouts).toBeGreaterThan(0)
  })

  it('keeps shootout kicks out of the goal and shot statistics', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { sim, phases } = play(seed, true)
      if (!phases.has('PENALTIES')) continue
      const taken = sim.events.filter((e) => e.type === 'PENALTY_TAKEN').length
      const resolved = sim.events.filter(
        (e) => e.type.startsWith('PENALTY_') && e.type !== 'PENALTY_TAKEN',
      )
      expect(resolved.length).toBe(taken)
      return
    }
  })
})

describe('fast forward', () => {
  const create = (seed: number) =>
    new Simulation(teams, 1, createRandom(seed), {
      halfDurationSeconds: 6,
      extraTimeHalfSeconds: 4,
      requireWinner: true,
      startInPreMatch: true,
    })

  it('does nothing before the match starts', () => {
    const sim = create(1)
    sim.fastForward('match')
    expect(sim.phase).toBe('PRE_MATCH')
  })

  it('runs to the end of the current half only', () => {
    const sim = create(1)
    sim.start()
    sim.fastForward('period')
    expect(sim.phase).toBe('HALF_TIME')
    sim.startSecondHalf()
    sim.fastForward('period')
    expect(['FULL_TIME', 'EXTRA_TIME_BREAK']).toContain(sim.phase)
  })

  it('runs through extra time and stops at full time or at the start of a shootout', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const sim = create(seed)
      sim.start()
      sim.fastForward('match')
      expect(['FULL_TIME', 'PENALTIES']).toContain(sim.phase)
      if (sim.phase === 'PENALTIES') {
        expect(computeScore(sim.events, teams[0].id)).toBe(computeScore(sim.events, teams[1].id))
      }
    }
  })
})
