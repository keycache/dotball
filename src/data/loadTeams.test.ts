import { describe, expect, it } from 'vitest'
import {
  ALL_TEAMS,
  FORMATIONS,
  TEAMS,
  buildFormation,
  buildTeam,
  type RosterData,
} from './loadTeams'
import argentinaData from './teams/argentina.json'
import { ATTRIBUTE_KEYS, overallRating } from '../game/models/types'

describe('team data', () => {
  it('loads Argentina and Spain with 11 unique starters and one goalkeeper each', () => {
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

  it('offers eight teams, each with an 18..23 player squad that can fill every formation', () => {
    expect(ALL_TEAMS).toHaveLength(16)
    expect(new Set(ALL_TEAMS.map((t) => t.id)).size).toBe(16)
    expect(new Set(ALL_TEAMS.flatMap((t) => t.squad.map((p) => p.id))).size).toBe(
      ALL_TEAMS.reduce((sum, t) => sum + t.squad.length, 0),
    )
    for (const team of ALL_TEAMS) {
      expect(team.squad.length).toBeGreaterThanOrEqual(18)
      expect(team.squad.length).toBeLessThanOrEqual(23)
      expect(team.squad.filter((p) => p.group === 'GK').length).toBeGreaterThanOrEqual(2)
      expect(new Set(team.squad.map((p) => p.id)).size).toBe(team.squad.length)
      for (const starter of team.players) expect(team.squad).toContain(starter)
    }
  })

  it('gives every player eight in-range attributes and an overall rating derived from them', () => {
    for (const team of ALL_TEAMS) {
      for (const player of team.squad) {
        for (const key of ATTRIBUTE_KEYS) {
          expect(player.attributes[key]).toBeGreaterThanOrEqual(1)
          expect(player.attributes[key]).toBeLessThanOrEqual(100)
        }
        expect(player.rating).toBe(overallRating(player.position, player.attributes))
      }
    }
  })

  it('weights attributes by position group', () => {
    const attributes = {
      attack: 100,
      defend: 20,
      transitionToAttack: 60,
      transitionToDefense: 60,
      ballControl: 60,
      accuracy: 60,
      pace: 60,
      shotPower: 60,
    }
    expect(overallRating('ST', attributes)).toBeGreaterThan(overallRating('CB', attributes))
  })

  it('rejects a roster with a missing starter', () => {
    const bad: RosterData = { ...argentinaData, players: argentinaData.players.slice(1) }
    expect(() => buildTeam(bad, FORMATIONS)).toThrow(/exactly 11 starters/)
  })

  it('rejects a squad that is too small', () => {
    const players = argentinaData.players.filter((_, i) => i < 11 || i === 11)
    expect(() => buildTeam({ ...argentinaData, players }, FORMATIONS)).toThrow(/18\.\.23/)
  })

  it('rejects a squad with only one goalkeeper', () => {
    const players = argentinaData.players.map((p) =>
      p.id === 'arg-rulli-g' ? { ...p, position: 'CB' } : p,
    )
    expect(() => buildTeam({ ...argentinaData, players }, FORMATIONS)).toThrow(/goalkeepers/)
  })

  it('rejects an out-of-range or missing attribute', () => {
    const tooHigh = argentinaData.players.map((p, i) =>
      i === 0 ? { ...p, attributes: { ...p.attributes, attack: 101 } } : p,
    )
    expect(() => buildTeam({ ...argentinaData, players: tooHigh }, FORMATIONS)).toThrow(/attack/)

    const missing = argentinaData.players.map((p, i) =>
      i === 0 ? { ...p, attributes: { ...p.attributes, ballControl: undefined } } : p,
    ) as unknown as RosterData['players']
    expect(() => buildTeam({ ...argentinaData, players: missing }, FORMATIONS)).toThrow(
      /ballControl/,
    )
  })

  it('rejects duplicate player ids', () => {
    const players = argentinaData.players.map((p, i) =>
      i === 12 ? { ...p, id: 'arg-messi-l' } : p,
    )
    expect(() => buildTeam({ ...argentinaData, players }, FORMATIONS)).toThrow(/unique/)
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
