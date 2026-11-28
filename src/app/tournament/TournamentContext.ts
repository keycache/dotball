import { createContext } from 'react'
import type { MatchResult, Tournament } from '../../tournament/tournament'

export interface TournamentApi {
  /** Tournament in progress, if any. */
  active?: Tournament
  /** Completed tournaments, newest first. */
  history: Tournament[]
  /** Set when saving or loading failed; play continues in memory. */
  storageError?: string
  /** Completed tournament that the next finished one would push out of history. */
  oldestAtRisk?: Tournament
  startTournament: (tournament: Tournament) => void
  recordResult: (fixtureId: string, result: MatchResult) => void
  restartTournament: () => void
  clearHistory: () => void
}

export const TournamentContext = createContext<TournamentApi | undefined>(undefined)
