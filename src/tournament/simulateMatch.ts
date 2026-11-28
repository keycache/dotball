import type { TeamDefinition } from '../game/models/types'
import { computeScore } from '../game/engine/matchEvents'
import { createRandom, type Random } from '../game/engine/random'
import { Simulation } from '../game/engine/Simulation'
import type { MatchResult, Stage } from './tournament'

const MAX_STEPS = 60 * 60 * 60

/** The stored result record for a finished simulation. */
export function resultFromSimulation(
  sim: Simulation,
  [a, b]: readonly [TeamDefinition, TeamDefinition],
): MatchResult {
  return {
    score: [computeScore(sim.events, a.id), computeScore(sim.events, b.id)],
    wentToExtraTime: sim.wentToExtraTime,
    shootout: sim.penaltyShootout ? [sim.shootoutScore(a.id), sim.shootoutScore(b.id)] : undefined,
    winnerId: sim.winnerId,
    events: [...sim.events],
    possession: sim.possessionBuckets.map((bucket) => [
      Math.round((bucket[a.id] ?? 0) * 10) / 10,
      Math.round((bucket[b.id] ?? 0) * 10) / 10,
    ]),
  }
}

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
  for (let i = 0; i < MAX_STEPS && sim.phase !== 'FULL_TIME'; i++) {
    if (sim.phase === 'HALF_TIME') sim.startSecondHalf()
    else if (sim.phase === 'EXTRA_TIME_BREAK') sim.startExtraTime()
    else if (sim.phase === 'EXTRA_TIME_HALF_TIME') sim.startExtraTimeSecondHalf()
    sim.step()
  }
  if (sim.phase !== 'FULL_TIME') throw new Error('Match did not finish')
  return resultFromSimulation(sim, teams)
}
