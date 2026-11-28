import { describe, expect, it } from 'vitest'
import { TEAMS } from '../../data/loadTeams'
import { SIM } from '../config/constants'
import { PITCH } from '../models/pitch'
import { FixedStepLoop } from './FixedStepLoop'
import { Simulation } from './Simulation'

function runSeconds(sim: Simulation, seconds: number, fps: number) {
  const loop = new FixedStepLoop()
  for (let i = 0; i < seconds * fps; i++) loop.advance(1 / fps, (dt) => sim.step(dt))
}

describe('FixedStepLoop', () => {
  it('runs the same number of steps regardless of frame rate', () => {
    const count = (fps: number) => {
      const loop = new FixedStepLoop()
      let steps = 0
      for (let i = 0; i < fps * 2; i++) steps += loop.advance(1 / fps, () => {})
      return steps
    }
    expect(Math.abs(count(30) - count(144))).toBeLessThanOrEqual(1)
  })

  it('clamps huge frame times', () => {
    const loop = new FixedStepLoop()
    expect(loop.advance(60, () => {})).toBeLessThanOrEqual(Math.ceil(0.25 / SIM.stepSeconds))
  })
})

describe('Simulation', () => {
  it('gives similar results at 30, 60 and 144 fps', () => {
    const results = [30, 60, 144].map((fps) => {
      const sim = new Simulation(TEAMS, 1)
      sim.kickBall()
      runSeconds(sim, 5, fps)
      return sim.players.map((p) => p.x)
    })
    results[0].forEach((x, i) => {
      expect(Math.abs(x - results[1][i])).toBeLessThan(15)
      expect(Math.abs(results[2][i] - results[1][i])).toBeLessThan(15)
    })
  })

  it('keeps players on the pitch', () => {
    const sim = new Simulation(TEAMS, 1)
    for (let i = 0; i < 6; i++) {
      sim.kickBall()
      runSeconds(sim, 10, 60)
    }
    for (const p of sim.players) {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(PITCH.length)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(PITCH.width)
    }
  })

  it('stops an out-of-play ball at the boundary and gives it to the nearest player', () => {
    const sim = new Simulation(TEAMS, 1)
    sim.ball.mode = 'LOOSE'
    sim.ball.ownerPlayerId = undefined
    sim.ball.x = 500
    sim.ball.y = 2
    sim.ball.vx = 0
    sim.ball.vy = -200
    sim.step()
    expect(sim.ball.y).toBe(0)
    expect(sim.ball.mode).toBe('CONTROLLED')
    expect(sim.ball.ownerPlayerId).toBeDefined()
    expect(sim.ball.vy).toBe(0)
  })

  it('settles a ball entering the goal mouth in the net instead of out of play', () => {
    const sim = new Simulation(TEAMS, 1)
    sim.ball.mode = 'LOOSE'
    sim.ball.ownerPlayerId = undefined
    sim.ball.x = 2
    sim.ball.y = PITCH.centreSpot.y
    sim.ball.vx = -300
    sim.ball.vy = 0
    sim.step()
    expect(sim.ball.mode).toBe('GOAL')
    expect(sim.ball.x).toBeLessThan(0)
  })

  it('does not send every player after the ball', () => {
    const sim = new Simulation(TEAMS, 1)
    sim.kickBall()
    runSeconds(sim, 3, 60)
    const chasing = sim.players.filter((p) => p.action === 'CHASE')
    expect(chasing.length).toBeLessThanOrEqual(2)
    expect(sim.players.filter((p) => p.action === 'POSITION').length).toBeGreaterThan(14)
  })

  it('keeps the goalkeeper near their goal while the ball is at the far end', () => {
    const sim = new Simulation(TEAMS, 1)
    sim.ball.mode = 'LOOSE'
    sim.ball.ownerPlayerId = undefined
    sim.ball.x = 900
    sim.ball.y = 340
    runSeconds(sim, 6, 60)
    const gk = sim.players.find((p) => p.playerId === TEAMS[0].players[0].id)!
    expect(gk.x).toBeLessThan(120)
  })
})
