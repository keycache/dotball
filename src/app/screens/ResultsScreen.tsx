import { useNavigate } from 'react-router-dom'
import PossessionTimeline from '../../components/PossessionTimeline'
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
import { useFlow } from '../flow/useFlow'

/** Final scoreline, winner banner, team stats and the extra statistics derived from the events. */
export default function ResultsScreen() {
  const flow = useFlow()
  const navigate = useNavigate()
  const result = flow.matchResult!
  const [home, away] = result.teams
  const [homeStats, awayStats] = result.stats

  const players = computePlayerStats(result.events, result.teams)
  const scorers = topScorers(players)
  const best = playerOfTheMatch(players)
  const shots = buildShotMap(result.events)
  const timeline = possessionTimeline(result.possessionBuckets, [home.id, away.id])
  const banner =
    homeStats.goals === awayStats.goals
      ? 'Draw'
      : `${(homeStats.goals > awayStats.goals ? home : away).country} WINS!`
  const sectionClass = 'rounded-lg bg-slate-800 p-3 text-slate-200'
  const headingClass = 'mb-2 text-lg font-semibold text-emerald-300'
  const cell = 'px-2 py-1 text-right tabular-nums'

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-white">Results</h1>
      <div className={`${sectionClass} text-center`}>
        <p className="text-3xl font-bold text-white" aria-label="Final score">
          {home.shortName} {homeStats.goals} - {awayStats.goals} {away.shortName}
        </p>
        <p className="text-lg font-bold text-amber-300">{banner}</p>
      </div>

      <div className={sectionClass}>
        <StatsTable
          teamNames={[home.shortName, away.shortName]}
          stats={result.stats}
          title="Final statistics"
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
        <h2 className={headingClass}>Shot map</h2>
        <ShotMap shots={shots} teams={[home, away]} />
      </div>

      <div className={sectionClass}>
        <h2 className={headingClass}>Possession timeline</h2>
        <PossessionTimeline
          buckets={timeline}
          teamNames={[home.shortName, away.shortName]}
          colours={[home.primaryColor, away.primaryColor]}
        />
      </div>

      <div className={`${sectionClass} overflow-x-auto`}>
        <h2 className={headingClass}>Players</h2>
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
      </div>

      <div className={`${sectionClass} overflow-x-auto`}>
        <h2 className={headingClass}>Ratings vs performance</h2>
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
                  <td className={`${cell} ${diff >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {diff >= 0 ? `+${diff}` : diff}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="mt-1 text-xs text-slate-400">
          Performance is scaled 0–100 from goals, shots, passes, tackles, interceptions and saves.
        </p>
      </div>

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
    </section>
  )
}
