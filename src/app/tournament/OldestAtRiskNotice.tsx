import { findTeam } from '../../data/loadTeams'
import type { Tournament } from '../../tournament/tournament'
import { formatDate } from './formatDate'

/** Warns that finishing another tournament will drop the oldest saved one. */
export default function OldestAtRiskNotice({ oldest }: { oldest: Tournament | undefined }) {
  if (!oldest) return null
  return (
    <p role="alert" className="rounded bg-amber-900 p-2 text-sm text-amber-100">
      History is full: when this tournament finishes, the oldest saved one (
      {oldest.championId ? `${findTeam(oldest.championId).country} champions, ` : ''}
      {formatDate(oldest.completedAt)}) will be deleted.
    </p>
  )
}
