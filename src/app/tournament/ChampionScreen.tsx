import { Link, Navigate } from 'react-router-dom'
import Confetti from '../../components/Confetti'
import { ALL_TEAMS, findTeam } from '../../data/loadTeams'
import { fixtureLabel, topScorers, type Fixture } from '../../tournament/tournament'
import { useTournament } from './useTournament'

const country = (id: string) => findTeam(id).country

const PLAYER_NAMES = new Map(
  ALL_TEAMS.flatMap((team) =>
    team.squad.map((p) => [p.id, `${p.firstName} ${p.lastName}`] as const),
  ),
)

function resultLine(f: Fixture): string {
  const r = f.result
  if (!r) return ''
  let text = `${country(f.teamIds[0])} ${r.score[0]} – ${r.score[1]} ${country(f.teamIds[1])}`
  if (r.shootout) text += ` (pens ${r.shootout[0]}–${r.shootout[1]})`
  else if (r.wentToExtraTime) text += ' (a.e.t.)'
  return text
}

export default function ChampionScreen() {
  const { history } = useTournament()
  // A finished tournament leaves the hub and becomes the newest history entry.
  const tournament = history[0]
  if (!tournament?.championId) return <Navigate to="/tournament" replace />
  const final = tournament.fixtures.find((f) => f.stage === 'FINAL')
  const knockouts = tournament.fixtures.filter((f) => f.stage !== 'GROUP')
  const scorers = topScorers(tournament, 5)
  const button = 'rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600'

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-3 text-slate-200">
      <Confetti level="champion" />
      <div className="rounded bg-emerald-900 p-6 text-center">
        <div className="text-5xl" aria-hidden="true">
          🏆
        </div>
        <h1 className="mt-2 text-3xl font-bold text-amber-300">
          {country(tournament.championId)} are the champions!
        </h1>
        {final && <p className="mt-2 text-lg text-white">Final: {resultLine(final)}</p>}
      </div>

      <section aria-label="Knockout results">
        <h2 className="font-semibold text-white">Knockout results</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {knockouts.map((f) => (
            <li key={f.id}>
              <span className="text-slate-400">{fixtureLabel(f)}: </span>
              {resultLine(f)}
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Top scorers">
        <h2 className="font-semibold text-white">Top scorers</h2>
        {scorers.length === 0 ? (
          <p className="text-sm text-slate-400">No goals were scored.</p>
        ) : (
          <ol className="list-decimal pl-5 text-sm">
            {scorers.map((s) => (
              <li key={s.playerId}>
                {PLAYER_NAMES.get(s.playerId) ?? s.playerId} ({country(s.teamId)}) — {s.goals}
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        {final && (
          <Link to={`/tournament/history/${tournament.id}/match/${final.id}`} className={button}>
            Final match report
          </Link>
        )}
        <Link to="/tournament/new" className={button}>
          New tournament
        </Link>
        <Link to="/tournament/history" className={button}>
          History
        </Link>
        <Link to="/" className={button}>
          Home
        </Link>
      </div>
    </section>
  )
}
