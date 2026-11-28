import { useMemo, useState, type ReactNode } from 'react'
import { FlowContext, INITIAL_FLOW, type FlowApi, type FlowState } from './FlowContext'

export default function FlowProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FlowState>(INITIAL_FLOW)

  const api = useMemo<FlowApi>(
    () => ({
      ...state,
      // Changing teams invalidates any later step, but the chosen half length is kept.
      selectTeams: (teamIds) =>
        setState((s) => ({ ...INITIAL_FLOW, teamIds, halfSeconds: s.halfSeconds })),
      confirmLineups: (lineups) => setState((s) => ({ ...s, lineups })),
      setHalfSeconds: (halfSeconds) => setState((s) => ({ ...s, halfSeconds })),
      finishMatch: (matchResult) => setState((s) => ({ ...s, matchResult })),
      playAgain: () => setState((s) => ({ ...s, matchResult: undefined })),
      reset: () => setState(INITIAL_FLOW),
    }),
    [state],
  )

  return <FlowContext.Provider value={api}>{children}</FlowContext.Provider>
}
