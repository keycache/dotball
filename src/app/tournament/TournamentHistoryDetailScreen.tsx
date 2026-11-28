import { Link, Navigate, useParams } from 'react-router-dom'
import { findTeam } from '../../data/loadTeams'
import { formatDate } from './formatDate'
import TournamentTabs from './TournamentTabs'
import { useTournament } from './useTournament'

/** Read-only view of one completed tournament; played matches link to their saved report. */
export default function TournamentHistoryDetailScreen() {
  const { id } = useParams()
  const { history } = useTournament()
  const tournament = history.find((t) => t.id === id)
  if (!tournament) return <Navigate to="/tournament/history" replace />
  const button = 'rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600'
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-3 text-slate-200">
      <h1 className="text-2xl font-bold text-white">
        Tournament · {formatDate(tournament.completedAt)}
      </h1>
      {tournament.championId && (
        <p className="rounded bg-emerald-900 p-3 text-lg">
          Champion: <strong>{findTeam(tournament.championId).country}</strong>
        </p>
      )}
      <TournamentTabs
        tournament={tournament}
        matchHref={(fixture) => `/tournament/history/${tournament.id}/match/${fixture.id}`}
      />
      <p className="text-sm text-slate-400">Select a score to open that match&apos;s report.</p>
      <div className="flex gap-2">
        <Link to="/tournament/history" className={button}>
          Back to history
        </Link>
      </div>
    </section>
  )
}
