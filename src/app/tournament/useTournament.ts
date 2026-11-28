import { useContext } from 'react'
import { TournamentContext, type TournamentApi } from './TournamentContext'

export function useTournament(): TournamentApi {
  const api = useContext(TournamentContext)
  if (!api) throw new Error('useTournament must be used inside TournamentProvider')
  return api
}
