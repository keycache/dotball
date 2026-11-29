import { useNavigate } from 'react-router-dom'
import { useState, type ReactNode } from 'react'
import PossessionTimeline from '../../components/PossessionTimeline'
import Flag from '../../components/Flag'
import ShotMap from '../../components/ShotMap'
import StatsTable from '../../components/StatsTable'
import {
  buildShotMap,
  computePlayerStats,
  passAccuracyPercent,
  playerOfTheMatch,
  possessionTimeline,
  topScorers,
} from '../../game/engine/matchReport'
import type { MatchResult } from '../flow/FlowContext'
import { useFlow } from '../flow/useFlow'

type ReportTab = 'shots' | 'possession' | 'players' | 'ratings'

interface MatchReportProps {
  result: MatchResult
  /** Replaces the default "X WINS!" / "Draw" banner, e.g. for shootout results. */
  banner?: string
  /** Extra line under the banner. */
  detail?: string
  children?: ReactNode
}

/** Final scoreline, winner banner, team stats and the extra statistics derived from the events. */
export function MatchReport({
  result,
  banner: bannerOverride,
  detail,
  children,
}: MatchReportProps) {
  const [home, away] = result.teams
  const [homeStats, awayStats] = result.stats
  // Saved tournament matches keep their events but not the possession counters.
  const hasPossession = result.possessionBuckets.length > 0
  const [tab, setTab] = useState<ReportTab>('shots')
  const tabs: [ReportTab, string][] = [
    ['shots', 'Shot map'],
    ...(hasPossession ? ([['possession', 'Possession timeline']] as [ReportTab, string][]) : []),
    ['players', 'Players'],
    ['ratings', 'Ratings vs performance'],
  ]
  const activeTab = tabs.some(([id]) => id === tab) ? tab : 'shots'

  const players = computePlayerStats(result.events, result.teams)
  const scorers = topScorers(players)
  const best = playerOfTheMatch(players)
  const shots = buildShotMap(result.events)
  const timeline = possessionTimeline(result.possessionBuckets, [home.id, away.id])
  const banner =
    bannerOverride ??
    (homeStats.goals === awayStats.goals
      ? 'Draw'
      : `${(homeStats.goals > awayStats.goals ? home : away).country} WINS!`)
  const sectionClass = 'rounded-lg bg-slate-800 p-3 text-slate-200'
  const headingClass = 'mb-2 text-lg font-semibold text-emerald-300'
  const cell = 'px-2 py-1 text-right tabular-nums'

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-white">Results</h1>
      <div className={`${sectionClass} text-center`}>
        <p
          className="flex items-center justify-center gap-3 text-3xl font-bold text-white"
          aria-label="Final score"
        >
          {home.shortName}
          <Flag teamId={home.id} className="h-6 w-9" />
          <span>
            {homeStats.goals} - {awayStats.goals}
          </span>
          <Flag teamId={away.id} className="h-6 w-9" />
          {away.shortName}
        </p>
        <p className="text-lg font-bold text-amber-300">{banner}</p>
        {detail && <p className="text-sm text-slate-300">{detail}</p>}
      </div>

      <div className={sectionClass}>
        <StatsTable
          teamNames={[home.shortName, away.shortName]}
          stats={result.stats}
          title="Final statistics"
          hidePossession={!hasPossession}
        />
      </div>

      <div className={sectionClass}>
        <h2 className={headingClass}>Highlights</h2>
        <ul className="space-y-1 text-sm">
          <li>
            Top scorer:{' '}
            {scorers.length === 0
              ? 'none'
              : scorers.map((s) => `${s.name} (${s.goals})`).join(', ')}
          </li>
          <li>
            Player of the match: {best ? `${best.name} (${best.performance.toFixed(1)})` : 'n/a'}
          </li>
          <li>
            Pass accuracy: {home.shortName} {passAccuracyPercent(result.events, home.id)}% ·{' '}
            {away.shortName} {passAccuracyPercent(result.events, away.id)}%
          </li>
        </ul>
      </div>

      <div className={sectionClass}>
        <div className="mb-3 flex flex-wrap gap-1" role="tablist">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              className={`rounded px-3 py-2 text-sm ${activeTab === id ? 'bg-slate-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="h-[40rem] max-h-[75vh] overflow-auto">
          {/* Fixed height so switching tabs never resizes the page; short content is centred. */}
          <div className="flex min-h-full flex-col justify-center">
            {activeTab === 'shots' && <ShotMap shots={shots} teams={[home, away]} />}
            {activeTab === 'possession' && (
              <PossessionTimeline
                buckets={timeline}
                teamNames={[home.shortName, away.shortName]}
                colours={[home.primaryColor, away.primaryColor]}
              />
            )}
            {activeTab === 'players' && (
              <table className="w-full text-sm" aria-label="Player statistics">
                <thead className="text-slate-400">
                  <tr>
                    <th className="px-2 py-1 text-left">Player</th>
                    <th className={cell}>G</th>
                    <th className={cell}>Shots</th>
                    <th className={cell}>Passes</th>
                    <th className={cell}>Tackles</th>
                  </tr>
                </thead>
                <tbody>
                  {players.map((p) => (
                    <tr key={p.playerId} className="border-t border-slate-700">
                      <td className="px-2 py-1">
                        {p.name}{' '}
                        <span className="text-slate-500">
                          {p.teamId === home.id ? home.shortName : away.shortName}
                        </span>
                      </td>
                      <td className={cell}>{p.goals}</td>
                      <td className={cell}>{p.shots}</td>
                      <td className={cell}>
                        {p.passesCompleted}/{p.passAttempts}
                      </td>
                      <td className={cell}>{p.tacklesWon}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {activeTab === 'ratings' && (
              <>
                <table className="w-full text-sm" aria-label="Ratings versus performance">
                  <thead className="text-slate-400">
                    <tr>
                      <th className="px-2 py-1 text-left">Player</th>
                      <th className={cell}>Attr. avg</th>
                      <th className={cell}>Performance</th>
                      <th className={cell}>vs rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {players.map((p) => {
                      const diff = Math.round(p.performance * 10 - p.attributeAverage)
                      return (
                        <tr key={p.playerId} className="border-t border-slate-700">
                          <td className="px-2 py-1">{p.name}</td>
                          <td className={cell}>{p.attributeAverage}</td>
                          <td className={cell}>{(p.performance * 10).toFixed(0)}</td>
                          <td
                            className={`${cell} ${diff >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}
                          >
                            {diff >= 0 ? `+${diff}` : diff}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                <p className="mt-1 text-xs text-slate-400">
                  Performance is scaled 0–100 from goals, shots, passes, tackles, interceptions and
                  saves.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {children}
    </section>
  )
}

export default function ResultsScreen() {
  const flow = useFlow()
  const navigate = useNavigate()
  return (
    <MatchReport result={flow.matchResult!}>
      <div className="flex gap-2">
        <button
          type="button"
          className="rounded bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-500"
          onClick={() => {
            flow.playAgain()
            navigate('/match')
          }}
        >
          Play again
        </button>
        <button
          type="button"
          className="rounded bg-slate-700 px-4 py-2 text-white hover:bg-slate-600"
          onClick={() => {
            flow.reset()
            navigate('/')
          }}
        >
          New match
        </button>
      </div>
    </MatchReport>
  )
}
