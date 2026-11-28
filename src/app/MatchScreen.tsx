import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFlow } from './flow/useFlow'
import Confetti from '../components/Confetti'
import FullTimeHold from '../components/FullTimeHold'
import HalfTimeCountdown from '../components/HalfTimeCountdown'
import SoccerField from '../components/SoccerField'
import StatsTable from '../components/StatsTable'
import { TEAMS } from '../data/loadTeams'
import type { TeamDefinition } from '../game/models/types'
import { FixedStepLoop } from '../game/engine/FixedStepLoop'
import { buildEventLog, formatMatchTime, type EventLogEntry } from '../game/engine/eventLog'
import { createRandom } from '../game/engine/random'
import type { TeamStats } from '../game/engine/matchEvents'
import { Simulation, type MatchPhase } from '../game/engine/Simulation'
import { MATCH } from '../game/config/constants'

interface MatchSummary {
  scoreline: [string, string]
  stats: [TeamStats, TeamStats] | undefined
  goals: string[]
  log: EventLogEntry[]
  phase: MatchPhase
  clock: string
  result: string
}

type BottomTab = 'updates' | 'stats'

const HALF_DURATION_OPTIONS = [15, 30, 60, 90, 120] as const
const LOG_LIMIT = 40

const PHASE_LABELS: Record<MatchPhase, string> = {
  PRE_MATCH: 'Pre-match',
  FIRST_HALF: '1st half',
  HALF_TIME: 'Half-time',
  SECOND_HALF: '2nd half',
  EXTRA_TIME_BREAK: 'Extra time',
  EXTRA_TIME_1: 'Extra time 1st half',
  EXTRA_TIME_HALF_TIME: 'Extra time half-time',
  EXTRA_TIME_2: 'Extra time 2nd half',
  PENALTIES: 'Penalty shootout',
  FULL_TIME: 'Full-time',
}

const STATS_TITLES: Record<MatchPhase, string> = {
  PRE_MATCH: 'Team statistics',
  FIRST_HALF: 'Live team statistics',
  HALF_TIME: 'Half-time statistics',
  SECOND_HALF: 'Live team statistics',
  EXTRA_TIME_BREAK: 'Team statistics',
  EXTRA_TIME_1: 'Live team statistics',
  EXTRA_TIME_HALF_TIME: 'Team statistics',
  EXTRA_TIME_2: 'Live team statistics',
  PENALTIES: 'Team statistics',
  FULL_TIME: 'Final statistics',
}

const EMPTY_SUMMARY: MatchSummary = {
  scoreline: ['', ''],
  stats: undefined,
  goals: [],
  log: [],
  phase: 'PRE_MATCH',
  clock: '',
  result: '',
}

type MatchTeams = readonly [TeamDefinition, TeamDefinition]

function createMatch(teams: MatchTeams, halfDurationSeconds: number): Simulation {
  return new Simulation(teams, 1, createRandom(Math.floor(Math.random() * 2 ** 31)), {
    halfDurationSeconds,
    startInPreMatch: true,
  })
}

function describeResult(simulation: Simulation, [a, b]: MatchTeams): string {
  const diff = simulation.score(a.id) - simulation.score(b.id)
  if (diff === 0) return 'Draw'
  return `${(diff > 0 ? a : b).country} WINS!`
}

function summarise(simulation: Simulation, teams: MatchTeams): MatchSummary {
  const { events } = simulation
  const names = new Map(teams.flatMap((t) => t.players.map((p) => [p.id, p.lastName] as const)))
  const nameOf = (id: string | undefined) => names.get(id ?? '') ?? 'Unknown'
  return {
    phase: simulation.phase,
    clock: formatMatchTime(simulation.remainingSeconds),
    result: simulation.phase === 'FULL_TIME' ? describeResult(simulation, teams) : '',
    scoreline: [
      `${teams[0].shortName} ${simulation.score(teams[0].id)}`,
      `${simulation.score(teams[1].id)} ${teams[1].shortName}`,
    ],
    stats: simulation.teamStats(),
    log: buildEventLog(events, nameOf, LOG_LIMIT),
    goals: events
      .filter((e) => e.type === 'GOAL')
      .map((e) => {
        const team = teams.find((t) => t.id === e.teamId)!
        return `${nameOf(e.playerId)} (${team.shortName}) ${formatMatchTime(e.timeSeconds)}`
      }),
  }
}

/** One column: controls, time controls and score, the pitch, then Match Updates / Stats tabs. */
export default function MatchScreen() {
  const flow = useFlow()
  const navigate = useNavigate()
  const teams = useMemo<MatchTeams>(() => flow.lineups ?? [TEAMS[0], TEAMS[1]], [flow.lineups])
  const [home, away] = teams
  const [halfSeconds, setHalfSeconds] = useState<number>(MATCH.halfDurationSeconds)
  const [zoomEnabled, setZoomEnabled] = useState(false)
  const [tab, setTab] = useState<BottomTab>('updates')
  const simulationRef = useRef<Simulation>(createMatch(teams, MATCH.halfDurationSeconds))
  const pausedRef = useRef(false)
  const [paused, setPaused] = useState(false)
  const [summary, setSummary] = useState<MatchSummary>(EMPTY_SUMMARY)

  useEffect(() => {
    const id = setInterval(() => setSummary(summarise(simulationRef.current, teams)), 250)
    return () => clearInterval(id)
  }, [teams])
  useEffect(() => {
    const loop = new FixedStepLoop()
    let last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const frameSeconds = (now - last) / 1000
      last = now
      if (!pausedRef.current) loop.advance(frameSeconds, (dt) => simulationRef.current.step(dt))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const getSnapshot = useMemo(() => () => simulationRef.current.getSnapshot(), [])

  const togglePause = () => {
    pausedRef.current = !pausedRef.current
    setPaused(pausedRef.current)
  }
  const refreshSummary = () => setSummary(summarise(simulationRef.current, teams))
  const startSecondHalf = () => {
    simulationRef.current.startSecondHalf()
    refreshSummary()
  }
  const goToResults = () => {
    const simulation = simulationRef.current
    flow.finishMatch({
      teams: [teams[0], teams[1]],
      events: [...simulation.events],
      stats: simulation.teamStats(),
      possessionBuckets: simulation.possessionBuckets.map((bucket) => ({ ...bucket })),
    })
    navigate('/results')
  }
  const buttonClass =
    'rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600 disabled:opacity-40'
  const tabClass = (active: boolean) =>
    `flex-1 rounded px-2 py-2 text-sm ${active ? 'bg-slate-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`
  const isLive = summary.phase === 'FIRST_HALF' || summary.phase === 'SECOND_HALF'

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button type="button" className={`${buttonClass} min-w-20`} onClick={togglePause}>
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            simulationRef.current = createMatch(teams, halfSeconds)
            pausedRef.current = false
            setPaused(false)
            refreshSummary()
          }}
        >
          Restart
        </button>
        <label className="flex items-center gap-1 text-sm text-slate-200">
          <input
            type="checkbox"
            checked={zoomEnabled}
            onChange={(e) => setZoomEnabled(e.target.checked)}
          />
          Camera zoom
        </label>
      </div>

      <div className="flex flex-col items-center gap-1 text-slate-300">
        <div className="flex items-center justify-center gap-2">
          <label className="text-sm text-slate-200" htmlFor="half-duration">
            Half length
          </label>
          <select
            id="half-duration"
            className="rounded bg-slate-700 px-2 py-2 text-sm text-white disabled:opacity-40"
            disabled={summary.phase !== 'PRE_MATCH'}
            value={halfSeconds}
            onChange={(e) => {
              const seconds = Number(e.target.value)
              setHalfSeconds(seconds)
              simulationRef.current = createMatch(teams, seconds)
            }}
          >
            {HALF_DURATION_OPTIONS.map((seconds) => (
              <option key={seconds} value={seconds}>
                {seconds} s
              </option>
            ))}
          </select>
          <button
            type="button"
            className={buttonClass}
            disabled={summary.phase !== 'PRE_MATCH'}
            onClick={() => simulationRef.current.start()}
          >
            Start match
          </button>
        </div>
        <span className="min-h-5 text-sm font-semibold text-emerald-300">
          {PHASE_LABELS[summary.phase]}
          {isLive && ` · ${summary.clock}`}
        </span>
        <div
          className="grid w-full grid-cols-[1fr_auto_1fr] items-baseline gap-3 text-2xl font-bold text-white"
          aria-label="Score"
        >
          <span className="text-right">{summary.scoreline[0]}</span>
          <span>-</span>
          <span className="text-left">{summary.scoreline[1]}</span>
        </div>
        <span className="min-h-5 text-sm font-bold text-amber-300">
          {summary.phase === 'FULL_TIME' && `Final Result: ${summary.result}`}
        </span>
        {summary.phase === 'FULL_TIME' && summary.result !== 'Draw' && <Confetti />}
        <div className="flex min-h-10 items-center">
          {summary.phase === 'FULL_TIME' && <FullTimeHold onDone={goToResults} />}
        </div>
      </div>

      <div className="relative aspect-[1050/680] w-full">
        <SoccerField getSnapshot={getSnapshot} zoomEnabled={zoomEnabled} />
        {summary.phase === 'HALF_TIME' && <HalfTimeCountdown onDone={startSecondHalf} />}
      </div>

      <div className="flex flex-col gap-2 rounded-lg bg-slate-800 p-3 text-slate-300">
        <div className="flex gap-1" role="tablist">
          {(
            [
              ['updates', 'Match Updates'],
              ['stats', 'Stats'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tabClass(tab === id)}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="h-72 overflow-y-auto" role="tabpanel">
          {tab === 'updates' && (
            <>
              <h2 className="sr-only">Match updates</h2>
              {summary.goals.length > 0 && (
                <p className="mb-2 text-xs text-amber-300">Goals: {summary.goals.join('  ·  ')}</p>
              )}
              <ul className="space-y-1 text-sm" aria-label="Match log">
                {summary.log.length === 0 && <li className="text-slate-500">No events yet</li>}
                {summary.log.map((entry) => (
                  <li key={entry.key}>
                    <span className="text-slate-500">{formatMatchTime(entry.timeSeconds)}</span>{' '}
                    {entry.text}
                  </li>
                ))}
              </ul>
            </>
          )}
          {tab === 'stats' &&
            (summary.stats ? (
              <StatsTable
                teamNames={[home.shortName, away.shortName]}
                stats={summary.stats}
                title={STATS_TITLES[summary.phase]}
              />
            ) : (
              <p className="text-sm text-slate-500">No statistics yet</p>
            ))}
        </div>
      </div>
    </div>
  )
}
