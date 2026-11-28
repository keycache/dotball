import { describe, expect, it } from 'vitest'
import { TEAMS } from '../../data/loadTeams'
import { Simulation } from '../engine/Simulation'
import { PITCH } from '../models/pitch'

const allIds = new Set(TEAMS.flatMap((t) => t.players.map((p) => p.id)))

function runSteps(sim: Simulation, seconds: number) {
  for (let i = 0; i < seconds * 60; i++) {
    sim.step()
    const { ball } = sim
    if (ball.mode === 'CONTROLLED') expect(allIds.has(ball.ownerPlayerId!)).toBe(true)
    else if (ball.mode === 'LOOSE') expect(ball.ownerPlayerId).toBeUndefined()
  }
}

describe('possession', () => {
  it('keeps a valid owner or a loose ball, and ball stays with a close owner', () => {
    const sim = new Simulation(TEAMS, 1)
    runSteps(sim, 0.2)
    const owner = sim.players.find((p) => p.playerId === sim.ball.ownerPlayerId)!
    expect(Math.hypot(owner.x - sim.ball.x, owner.y - sim.ball.y)).toBeLessThan(15)
  })

  it('lets a player acquire a slow loose ball', () => {
    const sim = new Simulation(TEAMS, 1)
    const target = sim.players[1]
    sim.ball.mode = 'LOOSE'
    sim.ball.ownerPlayerId = undefined
    sim.ball.x = target.x + 3
    sim.ball.y = target.y
    sim.ball.vx = 0
    sim.ball.vy = 0
    runSteps(sim, 0.5)
    expect(sim.ball.mode).toBe('CONTROLLED')
  })

  it('changes possession over a long run with random kicks', () => {
    const sim = new Simulation(TEAMS, 1)
    const owners = new Set<string>()
    const teams = new Set<string | undefined>()
    for (let k = 0; k < 20; k++) {
      sim.kickBall()
      runSteps(sim, 8)
      if (sim.ball.ownerPlayerId) owners.add(sim.ball.ownerPlayerId)
      teams.add(sim.possessionTeamId)
      if (sim.ball.mode === 'GOAL') sim.ball.mode = 'LOOSE'
    }
    expect(owners.size).toBeGreaterThan(1)
    expect(sim.ball.x).toBeGreaterThanOrEqual(-PITCH.goals.left.width)
  })

  it('a defender can tackle the carrier over time', () => {
    const sim = new Simulation(TEAMS, 1)
    const carrierTeam = sim.possessionTeamId
    const taker = sim.players.find((p) => p.playerId === sim.ball.ownerPlayerId)!
    const opponent = sim.players.find((p) => p.teamId !== carrierTeam)!
    let changed = false
    for (let i = 0; i < 60 * 120 && !changed; i++) {
      opponent.x = taker.x + 5
      opponent.y = taker.y
      sim.step()
      changed = sim.ball.ownerPlayerId !== taker.playerId
    }
    expect(changed).toBe(true)
  })
})
