import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { findTeam } from '../../data/loadTeams'
import { simulateMatch } from '../../tournament/simulateMatch'
import {
  fixtureLabel,
  groupTable,
  nextFixture,
  nextRoundFixtures,
  type Fixture,
  type Stage,
  type Tournament,
} from '../../tournament/tournament'
import { useTournament } from './useTournament'

type Tab = 'groups' | 'fixtures' | 'bracket'

const name = (id: string) => findTeam(id).country

function scoreText(f: Fixture): string {
  const r = f.result
  if (!r) return 'v'
  let text = `${r.score[0]} – ${r.score[1]}`
  if (r.shootout) text += ` (pens ${r.shootout[0]}–${r.shootout[1]})`
  else if (r.wentToExtraTime) text += ' (a.e.t.)'
  return text
}

function GroupsTab({ tournament }: { tournament: Tournament }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {tournament.groups.map((group) => (
        <table key={group.name} aria-label={`Group ${group.name}`} className="w-full text-sm">
          <caption className="text-left font-semibold text-white">Group {group.name}</caption>
          <thead className="text-slate-400">
            <tr>
              <th className="text-left">Team</th>
              {['P', 'W', 'D', 'L', 'GD', 'Pts'].map((h) => (
                <th key={h} className="w-8 text-right">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groupTable(tournament, group.name).map((row, i) => (
              <tr key={row.teamId} className={i < 2 ? 'text-emerald-300' : ''}>
                <td>{name(row.teamId)}</td>
                <td className="text-right">{row.played}</td>
                <td className="text-right">{row.won}</td>
                <td className="text-right">{row.drawn}</td>
                <td className="text-right">{row.lost}</td>
                <td className="text-right">{row.goalDifference}</td>
                <td className="text-right font-bold">{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  )
}

function FixtureRow({ fixture, isNext }: { fixture: Fixture; isNext: boolean }) {
  return (
    <li
      className={`flex items-center justify-between gap-2 rounded px-2 py-1 ${isNext ? 'bg-emerald-900' : ''}`}
    >
      <span className="flex-1 text-right">{name(fixture.teamIds[0])}</span>
      <span className="min-w-24 text-center font-mono">{scoreText(fixture)}</span>
      <span className="flex-1">{name(fixture.teamIds[1])}</span>
    </li>
  )
}

function FixturesTab({ tournament }: { tournament: Tournament }) {
  const next = nextFixture(tournament)
  const sections: [string, Fixture[]][] = []
  for (const f of tournament.fixtures) {
    const label = fixtureLabel(f).replace(/^Group [A-D], /, '')
    const key = f.stage === 'GROUP' ? label : fixtureLabel(f)
    const section = sections.find(([k]) => k === key)
    if (section) section[1].push(f)
    else sections.push([key, [f]])
  }
  return (
    <div className="flex flex-col gap-3">
      {sections.map(([title, fixtures]) => (
        <section key={title}>
          <h3 className="font-semibold text-white">{title}</h3>
          <ul>
            {fixtures.map((f) => (
              <FixtureRow key={f.id} fixture={f} isNext={f.id === next?.id} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function BracketTab({ tournament }: { tournament: Tournament }) {
  const columns: [Stage, string, number][] = [
    ['QUARTER_FINAL', 'Quarter-finals', 4],
    ['SEMI_FINAL', 'Semi-finals', 2],
    ['FINAL', 'Final', 1],
  ]
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {columns.map(([stage, title, count]) => {
        const fixtures = tournament.fixtures.filter((f) => f.stage === stage)
        return (
          <section key={stage} className="flex flex-col justify-around gap-2">
            <h3 className="font-semibold text-white">{title}</h3>
            {Array.from({ length: count }, (_, i) => {
              const f = fixtures[i]
              return (
                <div key={i} className="rounded bg-slate-800 p-2 text-sm">
                  {f ? (
                    <>
                      <div>{name(f.teamIds[0])}</div>
                      <div>{name(f.teamIds[1])}</div>
                      <div className="font-mono text-slate-300">{scoreText(f)}</div>
                    </>
                  ) : (
                    <div className="text-slate-500">To be decided</div>
                  )}
                </div>
              )
            })}
          </section>
        )
      })}
    </div>
  )
}

export default function TournamentHubScreen() {
  const { active, recordResult, restartTournament, storageError } = useTournament()
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('fixtures')
  const [busy, setBusy] = useState(false)
  if (!active) return <Navigate to="/tournament/new" replace />

  const next = nextFixture(active)
  const simulate = (fixtures: Fixture[]) => {
    setBusy(true)
    // Let the busy state paint before the synchronous simulation blocks the thread.
    setTimeout(() => {
      for (const f of fixtures) {
        const [a, b] = f.teamIds
        recordResult(
          f.id,
          simulateMatch([findTeam(a), findTeam(b)], f.stage, active.halfDurationSeconds),
        )
      }
      setBusy(false)
    }, 30)
  }
  const button =
    'rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600 disabled:opacity-40'
  const tabClass = (t: Tab) =>
    `flex-1 rounded px-2 py-2 text-sm ${tab === t ? 'bg-slate-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-3 text-slate-200">
      <h1 className="text-2xl font-bold text-white">Tournament</h1>
      {storageError && (
        <p role="alert" className="rounded bg-amber-900 p-2 text-amber-100">
          {storageError}
        </p>
      )}
      {active.championId ? (
        <p className="rounded bg-emerald-900 p-3 text-lg">
          Champion: <strong>{name(active.championId)}</strong>
        </p>
      ) : (
        next && (
          <div className="flex flex-col gap-2 rounded bg-slate-800 p-3">
            <div className="text-sm text-slate-400">Next match · {fixtureLabel(next)}</div>
            <div className="text-xl font-bold text-white">
              {name(next.teamIds[0])} v {name(next.teamIds[1])}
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
        )
      )}
      <div role="tablist" className="flex gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'groups'}
          className={tabClass('groups')}
          onClick={() => setTab('groups')}
        >
          Groups
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'fixtures'}
          className={tabClass('fixtures')}
          onClick={() => setTab('fixtures')}
        >
          Fixtures / Results
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bracket'}
          className={tabClass('bracket')}
          onClick={() => setTab('bracket')}
        >
          Bracket
        </button>
      </div>
      {tab === 'groups' && <GroupsTab tournament={active} />}
      {tab === 'fixtures' && <FixturesTab tournament={active} />}
      {tab === 'bracket' && <BracketTab tournament={active} />}
      <div className="flex gap-2">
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
