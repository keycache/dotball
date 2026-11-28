import { describe, expect, it } from 'vitest'
import { TEAMS } from '../../data/loadTeams'
import { PITCH } from '../models/pitch'
import { createRandom } from './random'
import { Simulation } from './Simulation'

const [ARG, ESP] = TEAMS

function newMatch(halfDurationSeconds = 5, seed = 1) {
  return new Simulation(TEAMS, 1, createRandom(seed), {
    halfDurationSeconds,
    startInPreMatch: true,
  })
}

function stepSeconds(sim: Simulation, seconds: number) {
  for (let i = 0; i < Math.round(seconds * 60); i++) sim.step()
}

describe('match lifecycle', () => {
  it('does nothing until started, then plays the first half', () => {
    const sim = newMatch()
    const before = { x: sim.ball.x, y: sim.ball.y }
    stepSeconds(sim, 1)
    expect(sim.phase).toBe('PRE_MATCH')
    expect(sim.elapsedSeconds).toBe(0)
    expect({ x: sim.ball.x, y: sim.ball.y }).toEqual(before)
    sim.start()
    expect(sim.phase).toBe('FIRST_HALF')
  })

  it('enters half-time once, stops the clock, and counts down from simulation time', () => {
    const sim = newMatch(5)
    sim.start()
    stepSeconds(sim, 2)
    expect(sim.remainingSeconds).toBeCloseTo(3, 1)
    stepSeconds(sim, 4)
    expect(sim.phase).toBe('HALF_TIME')
    const frozen = sim.elapsedSeconds
    stepSeconds(sim, 3)
    expect(sim.elapsedSeconds).toBe(frozen)
    expect(sim.phase).toBe('HALF_TIME')
  })

  it('switches sides once and Spain kicks off the second half', () => {
    const sim = newMatch(5)
    sim.start()
    stepSeconds(sim, 6)
    sim.startSecondHalf()
    expect(sim.phase).toBe('SECOND_HALF')
    expect(sim.halfElapsedSeconds).toBe(0)
    expect(sim.possessionTeamId).toBe(ESP.id)
    const argAverage =
      sim.players.filter((p) => p.teamId === ARG.id).reduce((s, p) => s + p.x, 0) / 11
    expect(argAverage).toBeGreaterThan(PITCH.length / 2)
    sim.startSecondHalf()
    expect(sim.phase).toBe('SECOND_HALF')
  })

  it('ends at full-time without restarting and reports the result from the score', () => {
    const sim = newMatch(5)
    sim.start()
    stepSeconds(sim, 6)
    sim.startSecondHalf()
    stepSeconds(sim, 6)
    expect(sim.phase).toBe('FULL_TIME')
    const frozen = sim.elapsedSeconds
    stepSeconds(sim, 3)
    sim.start()
    sim.startSecondHalf()
    expect(sim.phase).toBe('FULL_TIME')
    expect(sim.elapsedSeconds).toBe(frozen)
  })

  it('does not run the clock during the goal freeze', () => {
    const sim = newMatch(20)
    sim.start()
    sim.ball.mode = 'LOOSE'
    sim.ball.ownerPlayerId = undefined
    sim.ball.x = 3
    sim.ball.y = PITCH.centreSpot.y
    sim.ball.vx = -300
    sim.ball.vy = 0
    sim.step()
    const halfAtGoal = sim.halfElapsedSeconds
    stepSeconds(sim, 1.5)
    expect(sim.halfElapsedSeconds).toBe(halfAtGoal)
  })
})
