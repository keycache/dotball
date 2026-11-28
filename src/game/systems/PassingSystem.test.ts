import { describe, expect, it } from 'vitest'
import { TEAMS } from '../../data/loadTeams'
import { computePassStats } from '../engine/matchEvents'
import { Simulation } from '../engine/Simulation'
import { createRandom } from '../engine/random'
import { passAccuracy, interceptChance } from './probabilities'
import { distanceToSegment } from './PassingSystem'

function runMatchSeconds(seed: number, seconds: number) {
  const sim = new Simulation(TEAMS, 1, createRandom(seed))
  const modes = new Set<string>()
  for (let i = 0; i < seconds * 60; i++) {
    sim.step()
    modes.add(sim.ball.mode)
  }
  return { sim, modes }
}

describe('pass probabilities', () => {
  it('stay bounded and respond to rating, distance and pressure', () => {
    expect(passAccuracy(90, 100, 0)).toBeGreaterThan(passAccuracy(60, 100, 0))
    expect(passAccuracy(80, 400, 0)).toBeLessThan(passAccuracy(80, 100, 0))
    expect(passAccuracy(80, 100, 3)).toBeLessThan(passAccuracy(80, 100, 0))
    expect(passAccuracy(1, 5000, 10)).toBeGreaterThanOrEqual(0.35)
    expect(passAccuracy(100, 0, 0)).toBeLessThanOrEqual(0.97)
    expect(interceptChance(100, 0)).toBeLessThanOrEqual(0.8)
    expect(interceptChance(1, 1)).toBeGreaterThanOrEqual(0.1)
  })
})

describe('distanceToSegment', () => {
  it('measures to the nearest point on the segment', () => {
    expect(distanceToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(3)
    expect(distanceToSegment({ x: 14, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(5)
  })
})

describe('passing in a simulated match', () => {
  it('players pass with a visible in-flight ball, and passes complete, fail or get intercepted', () => {
    const outcomes = new Set<string>()
    let sawPassing = false
    for (const seed of [1, 2, 3, 4, 5]) {
      const { sim, modes } = runMatchSeconds(seed, 120)
      sawPassing ||= modes.has('PASSING')
      sim.events.forEach((e) => outcomes.add(e.type))
    }
    expect(sawPassing).toBe(true)
    expect(outcomes.has('PASS_ATTEMPT')).toBe(true)
    expect(outcomes.has('PASS_COMPLETE')).toBe(true)
    expect(outcomes.has('PASS_INTERCEPTED') || outcomes.has('PASS_FAILED')).toBe(true)
  })

  it('pass statistics reconcile with match events', () => {
    const { sim } = runMatchSeconds(7, 180)
    const inFlight = sim.ball.mode === 'PASSING' || sim.ball.mode === 'LOOSE' ? 1 : 0
    let attempts = 0
    for (const team of TEAMS) {
      const s = computePassStats(sim.events, team.id)
      expect(s.completed + s.intercepted + s.failed).toBeLessThanOrEqual(s.attempts)
      attempts += s.attempts
    }
    const resolved = sim.events.filter(
      (e) => e.type.startsWith('PASS_') && e.type !== 'PASS_ATTEMPT',
    ).length
    expect(attempts - resolved).toBeGreaterThanOrEqual(0)
    expect(attempts - resolved).toBeLessThanOrEqual(inFlight)
  })

  it('does not move the ball instantly: a pass takes time to arrive', () => {
    const sim = new Simulation(TEAMS, 1, createRandom(3))
    let launchedAt: { x: number; y: number } | undefined
    let previous = { x: sim.ball.x, y: sim.ball.y }
    for (let i = 0; i < 60 * 60; i++) {
      sim.step()
      if (sim.ball.mode === 'PASSING') {
        launchedAt ??= previous
        expect(Math.hypot(sim.ball.x - previous.x, sim.ball.y - previous.y)).toBeLessThan(10)
      }
      previous = { x: sim.ball.x, y: sim.ball.y }
    }
    expect(launchedAt).toBeDefined()
  })
})
