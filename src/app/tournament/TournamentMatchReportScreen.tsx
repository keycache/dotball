import { Link, Navigate, useParams } from 'react-router-dom'
import { MatchReport } from '../screens/ResultsScreen'
import { reportFromFixture } from './savedMatchReport'
import { useTournament } from './useTournament'

/**
 * Match report for a played tournament fixture: the active tournament at /tournament/report/:fixtureId,
 * or a finished one at /tournament/history/:id/match/:fixtureId.
 */
export default function TournamentMatchReportScreen() {
  const { id, fixtureId } = useParams()
  const { active, history } = useTournament()
  const inHistory = id !== undefined
  const tournament = inHistory ? history.find((t) => t.id === id) : active
  const hub = inHistory ? `/tournament/history/${id}` : '/tournament'
  const fixture = tournament?.fixtures.find((f) => f.id === fixtureId)
  const report = fixture && reportFromFixture(fixture)
  if (!report) return <Navigate to={tournament ? hub : '/tournament/history'} replace />

  return (
    <MatchReport result={report.result} banner={report.banner} detail={report.detail}>
      <div className="flex gap-2">
        <Link
          to={hub}
          className="rounded bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-500"
        >
          {inHistory ? 'Back to tournament' : 'Continue'}
        </Link>
      </div>
    </MatchReport>
  )
}
