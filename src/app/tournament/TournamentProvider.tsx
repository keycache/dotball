import { useMemo, useState, type ReactNode } from 'react'
import { recordResult as applyResult } from '../../tournament/tournament'
import { TournamentStore, type StorageLike } from '../../tournament/storage'
import { TournamentContext, type TournamentApi } from './TournamentContext'

/** Holds the tournament store and re-renders consumers whenever it changes. */
export default function TournamentProvider({
  children,
  storage,
}: {
  children: ReactNode
  storage?: StorageLike | null
}) {
  const [store] = useState(() => new TournamentStore(storage))
  const [version, setVersion] = useState(0)

  const api = useMemo<TournamentApi>(() => {
    const refresh = () => setVersion((v) => v + 1)
    return {
      active: store.active,
      history: store.history,
      storageError: store.error,
      oldestAtRisk: store.oldestAtRisk,
      startTournament: (tournament) => {
        store.saveActive(tournament)
        refresh()
      },
      recordResult: (fixtureId, result) => {
        if (!store.active) return
        store.saveActive(applyResult(store.active, fixtureId, result))
        refresh()
      },
      restartTournament: () => {
        store.restartActive()
        refresh()
      },
      clearHistory: () => {
        store.clearHistory()
        refresh()
      },
    }
    // `version` signals that the mutable store changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, version])

  return <TournamentContext.Provider value={api}>{children}</TournamentContext.Provider>
}
