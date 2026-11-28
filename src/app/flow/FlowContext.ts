import { createContext } from 'react'
import type { TeamDefinition } from '../../game/models/types'

/** Selections made on the screens before the match; later screens depend on earlier ones. */
export interface FlowState {
  /** Ids of the two chosen teams (home first), or undefined until both are chosen. */
  teamIds: [string, string] | undefined
  /** The teams with their chosen formation and XI, once confirmed (same order as teamIds). */
  lineups: [TeamDefinition, TeamDefinition] | undefined
  matchFinished: boolean
}

export interface FlowApi extends FlowState {
  selectTeams: (teamIds: [string, string]) => void
  confirmLineups: (lineups: [TeamDefinition, TeamDefinition]) => void
  finishMatch: () => void
  /** Keeps the teams and line ups but allows a new match to be played. */
  playAgain: () => void
  /** Clears every selection. */
  reset: () => void
}

export const INITIAL_FLOW: FlowState = {
  teamIds: undefined,
  lineups: undefined,
  matchFinished: false,
}

export const FlowContext = createContext<FlowApi | undefined>(undefined)
