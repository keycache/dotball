import { Link, Navigate } from 'react-router-dom'
import Confetti from '../../components/Confetti'
import Flag from '../../components/Flag'
import { ALL_TEAMS, findTeam } from '../../data/loadTeams'
import { fixtureLabel, topScorers, type Fixture } from '../../tournament/tournament'
import { useTournament } from './useTournament'

const country = (id: string) => findTeam(id).country

const PLAYER_NAMES = new Map(
  ALL_TEAMS.flatMap((team) =>
    team.squad.map((p) => [p.id, `${p.firstName} ${p.lastName}`] as const),
  ),
)

function ResultLine({ fixture }: { fixture: Fixture }) {
  const r = fixture.result
  if (!r) return null
  const [home, away] = fixture.teamIds
  const note = r.shootout
    ? ` (pens ${r.shootout[0]}–${r.shootout[1]})`
    : r.wentToExtraTime
      ? ' (a.e.t.)'
      : ''
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      {country(home)}
      <Flag teamId={home} />
      <span>
        {r.score[0]} – {r.score[1]}
        {note}
      </span>
      <Flag teamId={away} />
      {country(away)}
    </span>
  )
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
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 p-3 text-slate-200">
      <Confetti level="champion" />
      <div className="rounded-xl border border-amber-400/60 bg-gradient-to-b from-emerald-700 to-emerald-950 p-6 text-center shadow-lg shadow-black/40">
        <div className="text-6xl drop-shadow" aria-hidden="true">
          🏆
        </div>
        <h1 className="mt-2 text-4xl font-extrabold text-amber-300 drop-shadow">
          {country(tournament.championId)} are the champions!
        </h1>
        {final && (
          <p className="mt-3 inline-block rounded-full bg-black/30 px-4 py-1 text-lg font-semibold text-white">
            Final: <ResultLine fixture={final} />
          </p>
        )}
      </div>

      <section aria-label="Knockout results" className="rounded-xl bg-slate-800 p-3">
        <h2 className="mb-2 text-lg font-bold text-amber-300">Knockout results</h2>
        <ul className="flex flex-col gap-1.5 text-sm">
          {knockouts.map((f) => (
            <li
              key={f.id}
              className="flex flex-wrap items-center gap-x-2 rounded bg-slate-900 px-3 py-2"
            >
              <span className="w-28 shrink-0 text-xs font-bold uppercase tracking-wide text-emerald-300">
                {fixtureLabel(f)}
              </span>
              <span className="font-semibold text-white">
                <ResultLine fixture={f} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Top scorers" className="rounded-xl bg-slate-800 p-3">
        <h2 className="mb-2 text-lg font-bold text-amber-300">Top scorers</h2>
        {scorers.length === 0 ? (
          <p className="text-sm text-slate-400">No goals were scored.</p>
        ) : (
          <ol className="flex flex-col gap-1.5 text-sm">
            {scorers.map((s, i) => (
              <li
                key={s.playerId}
                className="flex items-center gap-3 rounded bg-slate-900 px-3 py-2"
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? 'bg-amber-300 text-black' : 'bg-slate-700 text-white'}`}
                >
                  {i + 1}
                </span>
                <span className="flex flex-1 items-center gap-3 font-semibold text-white">
                  <Flag teamId={s.teamId} />
                  <span>
                    {PLAYER_NAMES.get(s.playerId) ?? s.playerId}{' '}
                    <span className="font-normal text-slate-400">({country(s.teamId)})</span>
                  </span>
                </span>
                <span className="text-lg font-bold text-amber-300">
                  {s.goals}
                  <span className="sr-only"> goals</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        {final && (
          <Link
            to={`/tournament/history/${tournament.id}/match/${final.id}`}
            className={`${button} bg-amber-400 font-semibold text-black hover:bg-amber-300`}
          >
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
