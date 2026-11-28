import { createContext } from 'react'

/** Selections made on the screens before the match; later screens depend on earlier ones. */
export interface FlowState {
  /** Ids of the two chosen teams (home first), or undefined until both are chosen. */
  teamIds: [string, string] | undefined
  lineupsConfirmed: boolean
  matchFinished: boolean
}

export interface FlowApi extends FlowState {
  selectTeams: (teamIds: [string, string]) => void
  confirmLineups: () => void
  finishMatch: () => void
  /** Keeps the teams and line ups but allows a new match to be played. */
  playAgain: () => void
  /** Clears every selection. */
  reset: () => void
}

export const INITIAL_FLOW: FlowState = {
  teamIds: undefined,
  lineupsConfirmed: false,
  matchFinished: false,
}

export const FlowContext = createContext<FlowApi | undefined>(undefined)
