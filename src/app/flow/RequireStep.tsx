import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useFlow } from './useFlow'

export type FlowStep = 'teams' | 'lineups' | 'match' | 'results'

/** Redirects to the nearest earlier screen whose selections are still missing. */
export default function RequireStep({ step, children }: { step: FlowStep; children: ReactNode }) {
  const flow = useFlow()
  if (step === 'teams') return <>{children}</>
  if (!flow.teamIds) return <Navigate to="/teams" replace />
  if (step === 'lineups') return <>{children}</>
  if (!flow.lineupsConfirmed) return <Navigate to="/lineups" replace />
  if (step === 'match') return <>{children}</>
  if (!flow.matchFinished) return <Navigate to="/match" replace />
  return <>{children}</>
}
