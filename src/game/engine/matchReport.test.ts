import { ALL_TEAMS } from '../../data/loadTeams'
import { createRandom } from './random'
import { Simulation } from './Simulation'
import type { MatchEvent } from './matchEvents'
import {
  buildShotMap,
  computePlayerStats,
  passAccuracyPercent,
  playerOfTheMatch,
  possessionTimeline,
  topScorers,
} from './matchReport'

const [a, b] = [ALL_TEAMS[0], ALL_TEAMS[1]]
const striker = a.players.find((p) => p.position === 'ST')!
const mid = a.players.find((p) => p.position === 'CM')!
const keeper = b.players.find((p) => p.position === 'GK')!

const ev = (e: Partial<MatchEvent> & Pick<MatchEvent, 'type'>): MatchEvent => ({
  timeSeconds: 1,
  teamId: a.id,
  playerId: striker.id,
  ...e,
})

const events: MatchEvent[] = [
  ev({ type: 'SHOT', onTarget: true, x: 0.1, y: 0.5 }),
  ev({ type: 'SHOT_SCORED' }),
  ev({ type: 'GOAL' }),
  ev({ type: 'SHOT', onTarget: true, x: 0.2, y: 0.4 }),
  ev({ type: 'SHOT_SAVED', otherPlayerId: keeper.id }),
  ev({ type: 'SHOT', onTarget: false, x: 0.3, y: 0.2 }),
  ev({ type: 'SHOT_MISSED' }),
  ev({ type: 'PASS_ATTEMPT', playerId: mid.id }),
  ev({ type: 'PASS_COMPLETE', playerId: mid.id, otherPlayerId: striker.id }),
  ev({ type: 'PASS_ATTEMPT', playerId: mid.id }),
  ev({ type: 'PASS_INTERCEPTED', playerId: mid.id, otherPlayerId: b.players[3].id, teamId: a.id }),
]

describe('match report', () => {
  const stats = computePlayerStats(events, [a, b])

  it('counts per-player goals, shots, passes and saves from events', () => {
    const s = stats.find((p) => p.playerId === striker.id)!
    expect([s.goals, s.shots, s.shotsOnTarget]).toEqual([1, 3, 2])
    const m = stats.find((p) => p.playerId === mid.id)!
    expect([m.passAttempts, m.passesCompleted]).toEqual([2, 1])
    expect(stats.find((p) => p.playerId === keeper.id)!.saves).toBe(1)
    expect(stats.find((p) => p.playerId === b.players[3].id)!.interceptions).toBe(1)
  })

  it('finds the top scorer and player of the match', () => {
    expect(topScorers(stats).map((p) => p.playerId)).toEqual([striker.id])
    expect(playerOfTheMatch(stats)!.playerId).toBe(striker.id)
    expect(topScorers(computePlayerStats([], [a, b]))).toEqual([])
  })

  it('computes pass accuracy per team', () => {
    expect(passAccuracyPercent(events, a.id)).toBe(50)
    expect(passAccuracyPercent(events, b.id)).toBe(0)
  })

  it('pairs each shot with its outcome', () => {
    expect(buildShotMap(events).map((s) => s.outcome)).toEqual(['GOAL', 'SAVED', 'MISSED'])
  })

  it('turns possession buckets into percentages', () => {
    const timeline = possessionTimeline(
      [
        { [a.id]: 3, [b.id]: 1 },
        { [a.id]: 0, [b.id]: 0 },
      ],
      [a.id, b.id],
    )
    expect(timeline).toEqual([
      { startSeconds: 0, first: 75, second: 25 },
      { startSeconds: 5, first: 0, second: 0 },
    ])
  })

  it('records shot origins and possession buckets in a real match', () => {
    const sim = new Simulation([a, b], 1, createRandom(3), { halfDurationSeconds: 30 })
    for (let i = 0; i < 60 * 40; i++) sim.step()
    const shots = sim.events.filter((e) => e.type === 'SHOT')
    expect(shots.length).toBeGreaterThan(0)
    for (const shot of shots) {
      expect(shot.x).toBeGreaterThanOrEqual(0)
      expect(shot.x).toBeLessThanOrEqual(1)
      expect(shot.y).toBeDefined()
    }
    expect(sim.possessionBuckets.length).toBeGreaterThan(0)
  })
})
