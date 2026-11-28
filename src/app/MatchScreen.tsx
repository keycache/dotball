import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFlow } from './flow/useFlow'
import Confetti from '../components/Confetti'
import type { ConfettiLevel } from '../components/confettiLevels'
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
import { resolveMatchKits } from '../game/rendering/matchKits'

interface MatchSummary {
  scoreline: [string, string]
  stats: [TeamStats, TeamStats] | undefined
  goals: string[]
  log: EventLogEntry[]
  phase: MatchPhase
  clock: string
  result: string
  /** Shootout tally and per-team kick record, present once a shootout has started. */
  shootoutScore?: [number, number]
  shootoutRecord?: [string, string]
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

/** The team's on-pitch dot colour (shirt fill with trim outline), shown beside the score. */
function KitDot({ team }: { team: TeamDefinition }) {
  return (
    <span
      role="img"
      aria-label={`${team.shortName} colour`}
      className="inline-block size-5 rounded-full border-2"
      style={{ backgroundColor: team.primaryColor, borderColor: team.secondaryColor }}
    />
  )
}

function createMatch(teams: MatchTeams, halfDurationSeconds: number, requireWinner: boolean) {
  return new Simulation(
    resolveMatchKits(teams),
    1,
    createRandom(Math.floor(Math.random() * 2 ** 31)),
    {
      halfDurationSeconds,
      requireWinner,
      startInPreMatch: true,
    },
  )
}

function describeResult(simulation: Simulation, teams: MatchTeams): string {
  const winner = teams.find((t) => t.id === simulation.winnerId)
  return winner ? `${winner.country} WINS!` : 'Draw'
}

/** Kick-by-kick shootout record per team, e.g. "✓ ✗ ✓". */
function shootoutRecord(simulation: Simulation, [a, b]: MatchTeams): [string, string] | undefined {
  const shootout = simulation.penaltyShootout
  if (!shootout) return undefined
  const row = (id: string) =>
    shootout.kicks
      .filter((k) => k.teamId === id)
      .map((k) => (k.outcome === 'SCORED' ? '✓' : '✗'))
      .join(' ')
  return [row(a.id), row(b.id)]
}

function summarise(simulation: Simulation, teams: MatchTeams): MatchSummary {
  const { events } = simulation
  const names = new Map(teams.flatMap((t) => t.players.map((p) => [p.id, p.lastName] as const)))
  const nameOf = (id: string | undefined) => names.get(id ?? '') ?? 'Unknown'
  return {
    phase: simulation.phase,
    clock: formatMatchTime(simulation.remainingSeconds),
    result: simulation.phase === 'FULL_TIME' ? describeResult(simulation, teams) : '',
    shootoutRecord: shootoutRecord(simulation, teams),
    shootoutScore: simulation.penaltyShootout
      ? [simulation.shootoutScore(teams[0].id), simulation.shootoutScore(teams[1].id)]
      : undefined,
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

export interface MatchPlayerProps {
  teams: MatchTeams
  /** A knockout match: a tie goes to extra time and a penalty shootout. */
  requireWinner?: boolean
  /** Fixed half length; when set the half-length picker and Restart are hidden. */
  fixedHalfSeconds?: number
  /** Stage heading, e.g. "Group B, Matchday 2". */
  heading?: string
  /** Extra line under the heading, e.g. the bracket position. */
  subheading?: string
  /** Where the full-time hold leads; shown on the Skip button. */
  destination?: string
  /** Confetti intensity when a team wins. */
  celebration?: ConfettiLevel
  /** Show buttons that instantly play to the end of the half or of the match. */
  fastForward?: boolean
  /** Called once, when the full-time hold ends or is skipped. */
  onFinished: (simulation: Simulation) => void
}

/** Quick match: lineups from the flow, results go to the results screen. */
export default function MatchScreen() {
  const flow = useFlow()
  const navigate = useNavigate()
  const teams = useMemo<MatchTeams>(() => flow.lineups ?? [TEAMS[0], TEAMS[1]], [flow.lineups])
  return (
    <MatchPlayer
      teams={teams}
      onFinished={(simulation) => {
        flow.finishMatch({
          teams: [teams[0], teams[1]],
          events: [...simulation.events],
          stats: simulation.teamStats(),
          possessionBuckets: simulation.possessionBuckets.map((bucket) => ({ ...bucket })),
        })
        navigate('/results')
      }}
    />
  )
}

/** One column: controls, time controls and score, the pitch, then Match Updates / Stats tabs. */
export function MatchPlayer({
  teams,
  requireWinner = false,
  fixedHalfSeconds,
  heading,
  subheading,
  destination,
  celebration,
  fastForward = false,
  onFinished,
}: MatchPlayerProps) {
  const [home, away] = teams
  const kits = useMemo(() => resolveMatchKits(teams), [teams])
  const [halfSeconds, setHalfSeconds] = useState<number>(
    fixedHalfSeconds ?? MATCH.halfDurationSeconds,
  )
  const [zoomEnabled, setZoomEnabled] = useState(false)
  const [tab, setTab] = useState<BottomTab>('updates')
  const simulationRef = useRef<Simulation>(createMatch(teams, halfSeconds, requireWinner))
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
  const startExtraTime = () => {
    simulationRef.current.startExtraTime()
    refreshSummary()
  }
  const startExtraTimeSecondHalf = () => {
    simulationRef.current.startExtraTimeSecondHalf()
    refreshSummary()
  }
  const finish = () => onFinished(simulationRef.current)
  const fastForwardTo = (target: 'period' | 'match') => {
    simulationRef.current.fastForward(target)
    refreshSummary()
  }
  const buttonClass =
    'rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600 disabled:opacity-40'
  const tabClass = (active: boolean) =>
    `flex-1 rounded px-2 py-2 text-sm ${active ? 'bg-slate-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`
  const isLive =
    summary.phase === 'FIRST_HALF' ||
    summary.phase === 'SECOND_HALF' ||
    summary.phase === 'EXTRA_TIME_1' ||
    summary.phase === 'EXTRA_TIME_2'

  return (
    <div
      className="mx-auto flex w-full flex-col gap-3 p-3"
      // Wide as the screen allows, but keep the pitch (aspect 1050:680) and controls on one screen.
      style={{ maxWidth: 'clamp(48rem, calc((100vh - 15rem) * 1.544), 90rem)' }}
    >
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          className={`${buttonClass} min-w-28`}
          disabled={summary.phase === 'FULL_TIME'}
          onClick={() => {
            if (summary.phase === 'PRE_MATCH') {
              simulationRef.current.start()
              refreshSummary()
            } else togglePause()
          }}
        >
          {summary.phase === 'PRE_MATCH' ? 'Start match' : paused ? 'Resume' : 'Pause'}
        </button>
        {fastForward && (
          <>
            <button
              type="button"
              className={buttonClass}
              disabled={!isLive}
              onClick={() => fastForwardTo('period')}
            >
              Skip to end of half
            </button>
            <button
              type="button"
              className={buttonClass}
              disabled={!isLive}
              onClick={() => fastForwardTo('match')}
            >
              Skip to full time
            </button>
          </>
        )}
        {fixedHalfSeconds === undefined && (
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              simulationRef.current = createMatch(teams, halfSeconds, requireWinner)
              pausedRef.current = false
              setPaused(false)
              refreshSummary()
            }}
          >
            Restart
          </button>
        )}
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
          {fixedHalfSeconds === undefined && (
            <>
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
                  simulationRef.current = createMatch(teams, seconds, requireWinner)
                }}
              >
                {HALF_DURATION_OPTIONS.map((seconds) => (
                  <option key={seconds} value={seconds}>
                    {seconds} s
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
        {heading && (
          <div className="text-center">
            <h1 className="text-lg font-bold text-white">{heading}</h1>
            {subheading && <p className="text-xs text-slate-400">{subheading}</p>}
          </div>
        )}
        <span className="min-h-5 text-sm font-semibold text-emerald-300">
          {PHASE_LABELS[summary.phase]}
          {isLive && ` · ${summary.clock}`}
        </span>
        <div
          className="grid w-full grid-cols-[1fr_auto_1fr] items-baseline gap-3 text-2xl font-bold text-white"
          aria-label="Score"
        >
          <span className="flex items-center justify-end gap-2">
            <KitDot team={kits[0]} />
            {summary.scoreline[0]}
          </span>
          <span>-</span>
          <span className="flex items-center justify-start gap-2">
            {summary.scoreline[1]}
            <KitDot team={kits[1]} />
          </span>
        </div>
        {summary.shootoutScore && summary.shootoutRecord && (
          <div className="w-full text-center text-sm text-white" aria-label="Penalty shootout">
            <div className="font-semibold">
              Penalties: {teams[0].shortName} {summary.shootoutScore[0]} –{' '}
              {summary.shootoutScore[1]} {teams[1].shortName}
            </div>
            <div className="font-mono text-slate-300">
              {teams[0].shortName} {summary.shootoutRecord[0]}
            </div>
            <div className="font-mono text-slate-300">
              {teams[1].shortName} {summary.shootoutRecord[1]}
            </div>
          </div>
        )}
        {summary.phase === 'FULL_TIME' && summary.result !== 'Draw' && (
          <Confetti level={celebration} />
        )}
        <div className="flex min-h-10 flex-wrap items-center justify-center gap-x-4 gap-y-1">
          {summary.phase === 'FULL_TIME' && (
            <>
              <span className="text-sm font-bold text-amber-300">
                Final Result: {summary.result}
              </span>
              <FullTimeHold destination={destination} onDone={finish} />
            </>
          )}
        </div>
      </div>

      <div className="relative aspect-[1050/680] w-full">
        <SoccerField getSnapshot={getSnapshot} zoomEnabled={zoomEnabled} />
        {summary.phase === 'HALF_TIME' && <HalfTimeCountdown onDone={startSecondHalf} />}
        {summary.phase === 'EXTRA_TIME_BREAK' && (
          <HalfTimeCountdown
            message="Full-time: level. Extra time starts in"
            ariaLabel="Extra time countdown"
            onDone={startExtraTime}
          />
        )}
        {summary.phase === 'EXTRA_TIME_HALF_TIME' && (
          <HalfTimeCountdown
            message="Extra time second half starts in"
            ariaLabel="Extra time second half countdown"
            onDone={startExtraTimeSecondHalf}
          />
        )}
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
