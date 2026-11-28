import type { TeamDefinition } from '../game/models/types'
import { computeScore } from '../game/engine/matchEvents'
import { createRandom, type Random } from '../game/engine/random'
import { Simulation } from '../game/engine/Simulation'
import type { MatchResult, Stage } from './tournament'

const MAX_STEPS = 60 * 60 * 60

/** Runs a whole match headlessly with each team's default XI and returns the result record. */
export function simulateMatch(
  teams: readonly [TeamDefinition, TeamDefinition],
  stage: Stage,
  halfDurationSeconds: number,
  random: Random = createRandom(Math.floor(Math.random() * 2 ** 31)),
): MatchResult {
  const sim = new Simulation(teams, 1, random, {
    halfDurationSeconds,
    requireWinner: stage !== 'GROUP',
  })
  let wentToExtraTime = false
  for (let i = 0; i < MAX_STEPS && sim.phase !== 'FULL_TIME'; i++) {
    if (sim.phase === 'HALF_TIME') sim.startSecondHalf()
    else if (sim.phase === 'EXTRA_TIME_BREAK') {
      wentToExtraTime = true
      sim.startExtraTime()
    } else if (sim.phase === 'EXTRA_TIME_HALF_TIME') sim.startExtraTimeSecondHalf()
    sim.step()
  }
  if (sim.phase !== 'FULL_TIME') throw new Error('Match did not finish')
  const [a, b] = teams
  return {
    score: [computeScore(sim.events, a.id), computeScore(sim.events, b.id)],
    wentToExtraTime,
    shootout: sim.penaltyShootout ? [sim.shootoutScore(a.id), sim.shootoutScore(b.id)] : undefined,
    winnerId: sim.winnerId,
    events: [...sim.events],
  }
}
