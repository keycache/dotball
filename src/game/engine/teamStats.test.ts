import { describe, expect, it } from 'vitest'
import { TEAMS } from '../../data/loadTeams'
import { computeTeamStats, possessionPercentages, type MatchEvent } from './matchEvents'
import { createRandom } from './random'
import { Simulation } from './Simulation'

const [ARG, ESP] = TEAMS

describe('possessionPercentages', () => {
  it('is 0% for both teams until someone has the ball, then totals 100%', () => {
    expect(possessionPercentages({ [ARG.id]: 0, [ESP.id]: 0 }, [ARG.id, ESP.id])).toEqual([0, 0])
    const [a, b] = possessionPercentages({ [ARG.id]: 7, [ESP.id]: 13 }, [ARG.id, ESP.id])
    expect(a).toBe(35)
    expect(a + b).toBe(100)
  })
})

describe('computeTeamStats', () => {
  it('credits interceptions and saves to the defending team and counts tackles', () => {
    const event = (type: MatchEvent['type'], teamId: string): MatchEvent => ({
      type,
      timeSeconds: 1,
      teamId,
      playerId: 'x',
    })
    const events = [
      event('PASS_INTERCEPTED', ARG.id),
      event('SHOT_SAVED', ARG.id),
      event('TACKLE_ATTEMPT', ESP.id),
      event('TACKLE_ATTEMPT', ESP.id),
      event('TACKLE_WON', ESP.id),
    ]
    const stats = computeTeamStats(events, ESP.id, ARG.id, 50)
    expect(stats.interceptions).toBe(1)
    expect(stats.saves).toBe(1)
    expect(stats.tackles).toEqual({ attempted: 2, successful: 1 })
  })
})

describe('team statistics in a simulated match', () => {
  it('reconcile with events, and possession excludes loose-ball time', () => {
    const sim = new Simulation(TEAMS, 1, createRandom(4))
    expect(sim.teamStats().map((s) => s.possessionPercent)).toEqual([0, 0])
    for (let i = 0; i < 60 * 120; i++) sim.step()

    const [a, b] = sim.teamStats()
    expect(a.possessionPercent + b.possessionPercent).toBe(100)
    const controlled = sim.possessionSeconds[ARG.id] + sim.possessionSeconds[ESP.id]
    expect(controlled).toBeLessThan(sim.elapsedSeconds)
    expect(a.goals).toBe(sim.score(ARG.id))
    expect(a.tackles.successful).toBeLessThanOrEqual(a.tackles.attempted)
    expect(a.tackles.attempted + b.tackles.attempted).toBeGreaterThan(0)
    expect(a.shotsOnTarget).toBeLessThanOrEqual(a.shots)
    expect(a.interceptions).toBe(
      sim.events.filter((e) => e.type === 'PASS_INTERCEPTED' && e.teamId === ESP.id).length,
    )
  })

  it('keeps final statistics available after full-time', () => {
    const sim = new Simulation(TEAMS, 1, createRandom(2), {
      halfDurationSeconds: 5,
      startInPreMatch: true,
    })
    sim.start()
    for (let i = 0; i < 60 * 12; i++) sim.step()
    sim.startSecondHalf()
    for (let i = 0; i < 60 * 12; i++) sim.step()
    expect(sim.phase).toBe('FULL_TIME')
    const before = JSON.stringify(sim.teamStats())
    for (let i = 0; i < 120; i++) sim.step()
    expect(JSON.stringify(sim.teamStats())).toBe(before)
  })
})
