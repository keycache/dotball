import { describe, expect, it } from 'vitest'
import { TEAMS } from '../../data/loadTeams'
import { SHOOTING } from '../config/constants'
import { computeScore, computeShotStats } from '../engine/matchEvents'
import { createRandom } from '../engine/random'
import { Simulation } from '../engine/Simulation'
import { PITCH } from '../models/pitch'
import { FIELD_LENGTH } from '../models/types'
import type { PlayerState } from '../models/types'
import { aimSigma, saveChance } from './probabilities'
import { launchShot, shotScore } from './ShootingSystem'

const [ARG, ESP] = TEAMS

function playerAt(x: number, y: number): PlayerState {
  return {
    playerId: 'p',
    teamId: 'arg',
    x,
    y,
    vx: 0,
    vy: 0,
    facing: 0,
    stamina: 100,
    action: 'CONTROL',
    cooldownSeconds: 0,
  }
}

describe('shot probabilities', () => {
  it('aim error shrinks with rating and grows with distance and pressure, within bounds', () => {
    expect(aimSigma(95, 150, 0)).toBeLessThan(aimSigma(60, 150, 0))
    expect(aimSigma(80, 300, 0)).toBeGreaterThan(aimSigma(80, 100, 0))
    expect(aimSigma(80, 150, 2)).toBeGreaterThan(aimSigma(80, 150, 0))
    expect(aimSigma(1, 9999, 99)).toBeLessThanOrEqual(80)
    expect(aimSigma(100, 0, 0)).toBeGreaterThanOrEqual(4)
  })

  it('save chance improves with rating and proximity, never certain', () => {
    expect(saveChance(90, 10, 40)).toBeGreaterThan(saveChance(60, 10, 40))
    expect(saveChance(80, 5, 40)).toBeGreaterThan(saveChance(80, 35, 40))
    expect(saveChance(100, 0, 40)).toBeLessThanOrEqual(0.85)
    expect(saveChance(1, 100, 40)).toBeGreaterThanOrEqual(0.05)
  })
})

describe('shotScore', () => {
  it('prefers close central shots and rejects out-of-range ones', () => {
    const centre = PITCH.centreSpot.y
    expect(shotScore(playerAt(FIELD_LENGTH - 100, centre), FIELD_LENGTH, 0)).toBeGreaterThan(
      shotScore(playerAt(FIELD_LENGTH - 250, centre), FIELD_LENGTH, 0),
    )
    expect(shotScore(playerAt(FIELD_LENGTH - 100, centre), FIELD_LENGTH, 0)).toBeGreaterThan(
      shotScore(playerAt(FIELD_LENGTH - 100, 40), FIELD_LENGTH, 0),
    )
    expect(shotScore(playerAt(300, centre), FIELD_LENGTH, 0)).toBe(-1)
    expect(shotScore(playerAt(FIELD_LENGTH - 100, centre), FIELD_LENGTH, 3)).toBeLessThan(
      shotScore(playerAt(FIELD_LENGTH - 100, centre), FIELD_LENGTH, 0),
    )
  })
})

describe('launchShot', () => {
  it('sends the ball along a straight line toward the goal line and flags on-target by crossing point', () => {
    const random = createRandom(5)
    let onTarget = 0
    for (let i = 0; i < 200; i++) {
      const ball = { x: 900, y: 340, vx: 0, vy: 0, mode: 'CONTROLLED' as const }
      const result = launchShot(ball, playerAt(900, 340), 90, 70, FIELD_LENGTH, 0, random)
      expect(ball.mode).toBe('SHOT')
      expect(ball.vx).toBeGreaterThan(0)
      expect(Math.hypot(ball.vx, ball.vy)).toBeCloseTo(SHOOTING.speed)
      const crossing = 340 + (ball.vy / ball.vx) * (FIELD_LENGTH - 900)
      expect(crossing).toBeCloseTo(result.crossingY)
      expect(result.onTarget).toBe(
        result.crossingY >= PITCH.goalMouth.yMin && result.crossingY <= PITCH.goalMouth.yMax,
      )
      if (result.onTarget) onTarget++
    }
    expect(onTarget).toBeGreaterThan(100)
    expect(onTarget).toBeLessThan(200)
  })
})

describe('goal detection and restart', () => {
  function sendBall(sim: Simulation, x: number, y: number, vx: number) {
    sim.ball.mode = 'LOOSE'
    sim.ball.ownerPlayerId = undefined
    sim.ball.x = x
    sim.ball.y = y
    sim.ball.vx = vx
    sim.ball.vy = 0
  }

  it('scores exactly once inside the goal mouth, freezes time, then restarts with the conceding team', () => {
    const sim = new Simulation(TEAMS, 1)
    sendBall(sim, 3, PITCH.centreSpot.y, -300)
    sim.step()
    expect(sim.ball.mode).toBe('GOAL')
    const frozenAt = sim.elapsedSeconds

    for (let i = 0; i < 60 * 1.5; i++) sim.step()
    expect(sim.elapsedSeconds).toBe(frozenAt)
    expect(sim.score(ESP.id)).toBe(1)
    expect(sim.score(ARG.id)).toBe(0)

    for (let i = 0; i < 60 * 1; i++) sim.step()
    expect(sim.score(ESP.id)).toBe(1)
    expect(sim.events.filter((e) => e.type === 'GOAL')).toHaveLength(1)
    expect(sim.possessionTeamId).toBe(ARG.id)
    expect(sim.ball.mode).not.toBe('GOAL')
    expect(
      Math.hypot(sim.ball.x - PITCH.centreSpot.x, sim.ball.y - PITCH.centreSpot.y),
    ).toBeLessThan(80)
    expect(sim.elapsedSeconds).toBeGreaterThan(frozenAt)
  })

  it('does not count a ball crossing the goal line outside the posts', () => {
    const sim = new Simulation(TEAMS, 1)
    sendBall(sim, 3, PITCH.goalMouth.yMin - 30, -300)
    sim.step()
    expect(sim.ball.mode).not.toBe('GOAL')
    expect(computeScore(sim.events, ARG.id) + computeScore(sim.events, ESP.id)).toBe(0)
  })
})

describe('shooting in a simulated match', () => {
  it('shots can miss, be saved or score, and statistics reconcile with events', () => {
    const outcomes = new Set<string>()
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const sim = new Simulation(TEAMS, 1, createRandom(seed))
      for (let i = 0; i < 60 * 240; i++) sim.step()

      for (const team of TEAMS) {
        const s = computeShotStats(sim.events, team.id)
        const resolved = s.saved + s.missed + s.scored
        expect(resolved).toBeLessThanOrEqual(s.shots)
        expect(s.shots - resolved).toBeLessThanOrEqual(1)
        expect(s.onTarget).toBeGreaterThanOrEqual(s.saved + s.scored)
        expect(s.scored).toBeLessThanOrEqual(computeScore(sim.events, team.id))
      }
      sim.events.forEach((e) => outcomes.add(e.type))
    }
    expect(outcomes.has('SHOT_SCORED')).toBe(true)
    expect(outcomes.has('SHOT_SAVED')).toBe(true)
    expect(outcomes.has('SHOT_MISSED')).toBe(true)
  })

  it('match continues after a goal', () => {
    const sim = new Simulation(TEAMS, 1)
    sim.ball.mode = 'LOOSE'
    sim.ball.ownerPlayerId = undefined
    sim.ball.x = 3
    sim.ball.y = PITCH.centreSpot.y
    sim.ball.vx = -300
    for (let i = 0; i < 60 * 20; i++) sim.step()
    expect(sim.elapsedSeconds).toBeGreaterThan(10)
    expect(sim.players.every((p) => p.x >= 0 && p.x <= FIELD_LENGTH)).toBe(true)
  })
})
