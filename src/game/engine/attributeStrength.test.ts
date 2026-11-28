import { ALL_TEAMS } from '../../data/loadTeams'
import type { PlayerAttributes, TeamDefinition } from '../models/types'
import { ATTRIBUTE_KEYS } from '../models/types'
import { createRandom } from './random'
import { Simulation } from './Simulation'

/** Copy of a team with every attribute shifted and unique ids, so it can face the original. */
function shifted(team: TeamDefinition, id: string, delta: number): TeamDefinition {
  const players = team.players.map((p) => {
    const attributes = { ...p.attributes }
    for (const key of ATTRIBUTE_KEYS) {
      attributes[key as keyof PlayerAttributes] = Math.max(
        1,
        Math.min(100, p.attributes[key] + delta),
      )
    }
    return { ...p, id: `${id}-${p.id}`, attributes }
  })
  return { ...team, id, shortName: id.toUpperCase(), players, squad: players }
}

function playMatch(a: TeamDefinition, b: TeamDefinition, seed: number): [number, number] {
  const sim = new Simulation([a, b], 1, createRandom(seed), { halfDurationSeconds: 20 })
  for (let i = 0; i < 20 * 60 && sim.phase === 'FIRST_HALF'; i++) sim.step()
  sim.startSecondHalf()
  for (let i = 0; i < 20 * 60 + 600 && sim.phase === 'SECOND_HALF'; i++) sim.step()
  return [sim.score(a.id), sim.score(b.id)]
}

describe('attribute-driven mechanics', () => {
  it('lets a stronger side score more over many matches without being deterministic', () => {
    const strong = shifted(ALL_TEAMS[0], 'strong', 12)
    const weak = shifted(ALL_TEAMS[1], 'weak', -12)
    let strongGoals = 0
    let weakGoals = 0
    let weakWins = 0
    for (let seed = 1; seed <= 40; seed++) {
      const [s, w] = playMatch(strong, weak, seed)
      strongGoals += s
      weakGoals += w
      if (w > s) weakWins++
    }
    expect(strongGoals).toBeGreaterThan(weakGoals)
    expect(strongGoals + weakGoals).toBeGreaterThan(0)
    expect(weakGoals + weakWins).toBeGreaterThan(0)
  })

  it('keeps even pairings at a few goals per short match', () => {
    let goals = 0
    for (let seed = 1; seed <= 30; seed++) {
      const [a, b] = playMatch(ALL_TEAMS[seed % 16], ALL_TEAMS[(seed + 5) % 16], seed)
      goals += a + b
    }
    const perMatch = goals / 30
    expect(perMatch).toBeGreaterThan(0.5)
    expect(perMatch).toBeLessThan(5)
  })
})
