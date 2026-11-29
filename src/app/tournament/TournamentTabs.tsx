import { useState } from 'react'
import { Link } from 'react-router-dom'
import { findTeam } from '../../data/loadTeams'
import Flag from '../../components/Flag'
import {
  describeScore,
  scoreNote,
  fixtureLabel,
  groupTable,
  nextFixture,
  type Fixture,
  type Stage,
  type Tournament,
} from '../../tournament/tournament'

type Tab = 'groups' | 'fixtures' | 'bracket'

const name = (id: string) => findTeam(id).country
const scoreText = (f: Fixture) => (f.result ? describeScore(f.result) : 'v')

interface TabsProps {
  tournament: Tournament
  /** When given, played matches link to their report page. */
  matchHref?: (fixture: Fixture) => string
}

function GroupsTab({ tournament }: TabsProps) {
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
                <td>
                  <span className="flex items-center gap-2">
                    <Flag teamId={row.teamId} />
                    {name(row.teamId)}
                  </span>
                </td>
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

function ScoreLink({ fixture, href }: { fixture: Fixture; href?: string }) {
  const text = scoreText(fixture)
  if (!fixture.result) return <>{text}</>
  const score = `${fixture.result.score[0]} – ${fixture.result.score[1]}`
  const note = scoreNote(fixture.result)
  const body = href ? (
    <Link
      to={href}
      className="underline decoration-dotted"
      aria-label={`Match report: ${name(fixture.teamIds[0])} ${text} ${name(fixture.teamIds[1])}`}
    >
      {score}
    </Link>
  ) : (
    score
  )
  return (
    <>
      {body}
      {note && <span className="block text-[10px] leading-3 text-slate-400">{note}</span>}
    </>
  )
}

function FixtureRow({
  fixture,
  isNext,
  href,
}: {
  fixture: Fixture
  isNext: boolean
  href?: string
}) {
  return (
    <li
      className={`flex items-center justify-between gap-2 rounded px-2 py-1 ${isNext ? 'bg-emerald-900' : ''}`}
    >
      <span className="flex flex-1 items-center justify-end gap-2">
        {name(fixture.teamIds[0])}
        <Flag teamId={fixture.teamIds[0]} />
      </span>
      <span className="min-w-24 text-center font-mono">
        <ScoreLink fixture={fixture} href={href} />
      </span>
      <span className="flex flex-1 items-center gap-2 whitespace-nowrap">
        <Flag teamId={fixture.teamIds[1]} />
        {name(fixture.teamIds[1])}
      </span>
      <span className="w-20 shrink-0 text-right text-sm">
        {fixture.result &&
          (href ? (
            <Link to={href} className="text-emerald-300 underline">
              Results
            </Link>
          ) : (
            <span className="text-slate-400">Played</span>
          ))}
      </span>
    </li>
  )
}

function FixturesTab({ tournament, matchHref }: TabsProps) {
  const next = nextFixture(tournament)
  const sections: [string, Fixture[]][] = []
  for (const f of tournament.fixtures) {
    const label = fixtureLabel(f).replace(/^Group [A-D], /, '')
    const key = f.stage === 'GROUP' ? label : fixtureLabel(f)
    const section = sections.find(([k]) => k === key)
    if (section) section[1].push(f)
    else sections.push([key, [f]])
  }
  const done = (fixtures: Fixture[]) => fixtures.every((f) => f.result)
  // The latest finished round stays on top, then rounds still to play, then older finished
  // rounds (oldest first). From the final onwards the whole list runs newest first.
  const finished = sections.filter(([, fs]) => done(fs))
  const latest = finished.slice(-1)
  const ordered =
    !next || next.stage === 'FINAL'
      ? [...sections].reverse()
      : [...latest, ...sections.filter(([, fs]) => !done(fs)), ...finished.slice(0, -1)]
  return (
    <div className="flex flex-col gap-3">
      {ordered.map(([title, fixtures]) => (
        <section key={title}>
          <h3 className="font-semibold text-white">{title}</h3>
          <ul>
            {fixtures.map((f) => (
              <FixtureRow key={f.id} fixture={f} isNext={f.id === next?.id} href={matchHref?.(f)} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function BracketTab({ tournament, matchHref }: TabsProps) {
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
                      {f.teamIds.map((id) => (
                        <div key={id} className="flex items-center gap-2">
                          <Flag teamId={id} />
                          {name(id)}
                        </div>
                      ))}
                      <div className="font-mono text-slate-300">
                        <ScoreLink fixture={f} href={matchHref?.(f)} />
                      </div>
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

const TABS: [Tab, string][] = [
  ['groups', 'Groups'],
  ['fixtures', 'Fixtures / Results'],
  ['bracket', 'Bracket'],
]

/** The Groups, Fixtures / Results and Bracket views shared by the hub and the history pages. */
export default function TournamentTabs({ tournament, matchHref }: TabsProps) {
  const [tab, setTab] = useState<Tab>('fixtures')
  return (
    <>
      <div role="tablist" className="flex gap-2">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`flex-1 rounded px-2 py-2 text-sm ${tab === id ? 'bg-slate-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'groups' && <GroupsTab tournament={tournament} />}
      {tab === 'fixtures' && <FixturesTab tournament={tournament} matchHref={matchHref} />}
      {tab === 'bracket' && <BracketTab tournament={tournament} matchHref={matchHref} />}
    </>
  )
}
