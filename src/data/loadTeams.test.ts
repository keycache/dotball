import { describe, expect, it } from 'vitest'
import { FORMATIONS, TEAMS, buildFormation, buildTeam, type RosterData } from './loadTeams'
import argentinaData from './teams/argentina.json'

describe('team data', () => {
  it('loads two teams with 11 unique players and one goalkeeper each', () => {
    for (const team of TEAMS) {
      expect(team.players).toHaveLength(11)
      expect(new Set(team.players.map((p) => p.id)).size).toBe(11)
      expect(team.players.filter((p) => p.position === 'GK')).toHaveLength(1)
    }
  })

  it('uses 4-3-3 for Argentina and 4-2-3-1 for Spain', () => {
    expect(TEAMS[0].formationId).toBe('4-3-3')
    expect(TEAMS[1].formationId).toBe('4-2-3-1')
  })

  it('rejects a roster with a missing player', () => {
    const bad: RosterData = { ...argentinaData, players: argentinaData.players.slice(1) }
    expect(() => buildTeam(bad, FORMATIONS)).toThrow(/exactly 11/)
  })

  it('rejects a player whose position does not match the slot', () => {
    const players = argentinaData.players.map((p, i) => (i === 1 ? { ...p, position: 'ST' } : p))
    expect(() => buildTeam({ ...argentinaData, players }, FORMATIONS)).toThrow(/does not match/)
  })

  it('rejects a formation with out-of-range coordinates', () => {
    const slots = FORMATIONS['4-3-3'].slots.map((s, i) => (i === 0 ? { ...s, x: 2 } : s))
    expect(() => buildFormation({ id: 'bad', name: 'bad', slots })).toThrow(/0\.\.1/)
  })
})
