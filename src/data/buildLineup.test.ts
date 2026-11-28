import { createRandom } from '../game/engine/random'
import { buildLineup } from './buildLineup'
import { ALL_TEAMS, FORMATIONS } from './loadTeams'

describe('buildLineup', () => {
  it('fills every slot of every formation with distinct squad players of the right group', () => {
    for (const team of ALL_TEAMS) {
      for (const formation of Object.values(FORMATIONS)) {
        const lineup = buildLineup(team, formation.id, createRandom(7))
        expect(lineup.formationId).toBe(formation.id)
        expect(lineup.players).toHaveLength(11)
        expect(new Set(lineup.players.map((p) => p.id)).size).toBe(11)
        expect(lineup.players.filter((p) => p.group === 'GK')).toHaveLength(1)
        lineup.players.forEach((p, i) => {
          expect(team.squad.some((s) => s.id === p.id)).toBe(true)
          expect(p.formationSlot).toEqual({ x: formation.slots[i].x, y: formation.slots[i].y })
        })
      }
    }
  })

  it('draws a different XI with another random sequence but the same formation', () => {
    const team = ALL_TEAMS[0]
    const ids = (seed: number) =>
      buildLineup(team, team.formationId, createRandom(seed))
        .players.map((p) => p.id)
        .join()
    const variants = new Set([1, 2, 3, 4, 5, 6].map(ids))
    expect(variants.size).toBeGreaterThan(1)
  })
})
