import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { findTeam } from '../../data/loadTeams'
import Flag from '../../components/Flag'
import { simulateMatch } from '../../tournament/simulateMatch'
import {
  fixtureLabel,
  nextFixture,
  nextRoundFixtures,
  type Fixture,
} from '../../tournament/tournament'
import OldestAtRiskNotice from './OldestAtRiskNotice'
import TournamentTabs from './TournamentTabs'
import { useTournament } from './useTournament'

const name = (id: string) => findTeam(id).country
const SIMULATION_STEP_MS = 400

export default function TournamentHubScreen() {
  const { active, oldestAtRisk, recordResult, restartTournament, storageError } = useTournament()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [finished, setFinished] = useState(false)
  const timers = useRef<number[]>([])
  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((id) => window.clearTimeout(id))
  }, [])
  // Once the final is recorded the tournament leaves `active`; show the champion, not "new".
  if (!active)
    return <Navigate to={finished ? '/tournament/champion' : '/tournament/new'} replace />

  const next = nextFixture(active)
  const simulate = (fixtures: Fixture[]) => {
    setBusy(true)
    if (fixtures.some((f) => f.stage === 'FINAL')) setFinished(true)
    // Record one match at a time so the scores appear one by one.
    fixtures.forEach((f, i) => {
      timers.current.push(
        window.setTimeout(
          () => {
            const [a, b] = f.teamIds
            recordResult(
              f.id,
              simulateMatch([findTeam(a), findTeam(b)], f.stage, active.halfDurationSeconds),
            )
            if (i === fixtures.length - 1) setBusy(false)
          },
          30 + i * SIMULATION_STEP_MS,
        ),
      )
    })
  }
  const button =
    'rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600 disabled:opacity-40'

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-3 text-slate-200">
      <h1 className="text-2xl font-bold text-white">Tournament</h1>
      {storageError && (
        <p role="alert" className="rounded bg-amber-900 p-2 text-amber-100">
          {storageError}
        </p>
      )}
      <OldestAtRiskNotice oldest={oldestAtRisk} />
      {next && (
        <div className="flex flex-col gap-2 rounded bg-slate-800 p-3">
          <div className="text-sm text-slate-400">Next match · {fixtureLabel(next)}</div>
          <div className="flex items-center gap-3 text-xl font-bold text-white">
            <Flag teamId={next.teamIds[0]} className="h-5 w-8" />
            {name(next.teamIds[0])} v {name(next.teamIds[1])}
            <Flag teamId={next.teamIds[1]} className="h-5 w-8" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={button}
              disabled={busy}
              onClick={() => navigate('/tournament/match')}
            >
              Play next match
            </button>
            <button
              type="button"
              className={button}
              disabled={busy}
              onClick={() => simulate([next])}
            >
              Auto-simulate this match
            </button>
            <button
              type="button"
              className={button}
              disabled={busy}
              onClick={() => simulate(nextRoundFixtures(active))}
            >
              Auto-simulate round
            </button>
          </div>
          {busy && <div role="status">Simulating…</div>}
        </div>
      )}
      <TournamentTabs
        tournament={active}
        matchHref={(fixture) => `/tournament/report/${fixture.id}`}
      />
      <div className="flex flex-wrap gap-2">
        <Link to="/" className={button}>
          Home
        </Link>
        <Link to="/tournament/history" className={button}>
          History
        </Link>
        <button
          type="button"
          className={button}
          onClick={() => {
            if (window.confirm('Restart the tournament? Progress on this one is discarded.'))
              restartTournament()
          }}
        >
          Restart tournament
        </button>
      </div>
    </section>
  )
}
