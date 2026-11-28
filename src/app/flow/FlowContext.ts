import { createContext } from 'react'
import type { MatchEvent, TeamStats } from '../../game/engine/matchEvents'
import type { TeamDefinition } from '../../game/models/types'
import { DEFAULT_HALF_SECONDS } from './halfDurations'

/** Everything the results screen needs from a finished match. */
export interface MatchResult {
  teams: [TeamDefinition, TeamDefinition]
  events: MatchEvent[]
  stats: [TeamStats, TeamStats]
  possessionBuckets: Record<string, number>[]
}

/** Selections made on the screens before the match; later screens depend on earlier ones. */
export interface FlowState {
  /** Ids of the two chosen teams (home first), or undefined until both are chosen. */
  teamIds: [string, string] | undefined
  /** The teams with their chosen formation and XI, once confirmed (same order as teamIds). */
  lineups: [TeamDefinition, TeamDefinition] | undefined
  /** Set when a match reaches full-time. */
  matchResult: MatchResult | undefined
  /** Length of each half in real seconds, chosen on the line ups screen. */
  halfSeconds: number
}

export interface FlowApi extends FlowState {
  selectTeams: (teamIds: [string, string]) => void
  confirmLineups: (lineups: [TeamDefinition, TeamDefinition]) => void
  setHalfSeconds: (seconds: number) => void
  finishMatch: (result: MatchResult) => void
  /** Keeps the teams and line ups but allows a new match to be played. */
  playAgain: () => void
  /** Clears every selection. */
  reset: () => void
}

export const INITIAL_FLOW: FlowState = {
  teamIds: undefined,
  lineups: undefined,
  matchResult: undefined,
  halfSeconds: DEFAULT_HALF_SECONDS,
}

export const FlowContext = createContext<FlowApi | undefined>(undefined)
