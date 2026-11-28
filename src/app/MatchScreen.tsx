import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFlow } from './flow/useFlow'
import Confetti from '../components/Confetti'
import SoccerField from '../components/SoccerField'
import StatsTable from '../components/StatsTable'
import TeamLineup from '../components/TeamLineup'
import { FORMATIONS, TEAMS, findTeam } from '../data/loadTeams'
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

type LeftTab = 'home' | 'away'

const HALF_DURATION_OPTIONS = [15, 30, 60, 90, 120] as const
const LOG_LIMIT = 40

const PHASE_LABELS: Record<MatchPhase, string> = {
  PRE_MATCH: 'Pre-match',
  FIRST_HALF: '1st half',
  HALF_TIME: 'Half-time',
  SECOND_HALF: '2nd half',
  FULL_TIME: 'Full-time',
}

const STATS_TITLES: Record<MatchPhase, string> = {
  PRE_MATCH: 'Team statistics',
  FIRST_HALF: 'Live team statistics',
  HALF_TIME: 'Half-time statistics',
  SECOND_HALF: 'Live team statistics',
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

/** Three columns: lineups/stats tabs, the pitch with match controls, and the live match updates. */
export default function MatchScreen() {
  const flow = useFlow()
  const navigate = useNavigate()
  const teams = useMemo<MatchTeams>(
    () =>
      flow.teamIds ? [findTeam(flow.teamIds[0]), findTeam(flow.teamIds[1])] : [TEAMS[0], TEAMS[1]],
    [flow.teamIds],
  )
  const [home, away] = teams
  const [halfSeconds, setHalfSeconds] = useState<number>(MATCH.halfDurationSeconds)
  const [zoomEnabled, setZoomEnabled] = useState(false)
  const [tab, setTab] = useState<LeftTab>('home')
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
  const buttonClass = 'rounded bg-slate-700 px-3 py-1 text-sm text-white hover:bg-slate-600'
  const tabClass = (active: boolean) =>
    `flex-1 rounded px-2 py-1 text-sm ${active ? 'bg-slate-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`
  const tabs: { id: LeftTab; label: string }[] = [
    { id: 'home', label: `${home.country} Line Up` },
    { id: 'away', label: `${away.country} Line Up` },
  ]
  const isLive = summary.phase === 'FIRST_HALF' || summary.phase === 'SECOND_HALF'

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 p-3 lg:grid-cols-[18rem_minmax(0,1fr)_18rem]">
      <aside className="flex min-h-0 flex-col gap-2 lg:overflow-y-auto">
        <div className="flex gap-1" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={tabClass(tab === t.id)}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        {tab === 'home' && (
          <TeamLineup
            team={home}
            formationName={FORMATIONS[home.formationId].name}
            kickoffNote="Kicks off the first half"
          />
        )}
        {tab === 'away' && (
          <TeamLineup
            team={away}
            formationName={FORMATIONS[away.formationId].name}
            kickoffNote="Kicks off the second half"
          />
        )}
        {summary.stats && (
          <div className="rounded-lg bg-slate-800 p-3">
            <StatsTable
              teamNames={[home.shortName, away.shortName]}
              stats={summary.stats}
              title={STATS_TITLES[summary.phase]}
            />
          </div>
        )}
      </aside>

      <section className="flex h-[60vh] min-h-64 min-w-0 flex-col gap-2 lg:h-auto">
        <div className="flex min-h-[5.5rem] flex-wrap content-start items-center justify-center gap-2">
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
          {summary.phase === 'PRE_MATCH' && (
            <div className="flex basis-full items-center justify-center gap-2">
              <label className="text-sm text-slate-200" htmlFor="half-duration">
                Half length
              </label>
              <select
                id="half-duration"
                className="rounded bg-slate-700 px-2 py-1 text-sm text-white"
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
                onClick={() => simulationRef.current.start()}
              >
                Start match
              </button>
            </div>
          )}
          {summary.phase === 'HALF_TIME' && (
            <div className="flex basis-full justify-center">
              <button
                type="button"
                className={buttonClass}
                onClick={() => simulationRef.current.startSecondHalf()}
              >
                Start second half
              </button>
            </div>
          )}
        </div>
        <div className="flex flex-col items-center text-slate-300">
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
          {summary.phase === 'FULL_TIME' && (
            <button
              type="button"
              className={`${buttonClass} mt-1`}
              onClick={() => {
                flow.finishMatch()
                navigate('/results')
              }}
            >
              View results
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1">
          <SoccerField getSnapshot={getSnapshot} zoomEnabled={zoomEnabled} />
        </div>
      </section>

      <aside className="flex min-h-0 flex-col gap-2 rounded-lg bg-slate-800 p-3 text-slate-300">
        <h2 className="text-lg font-semibold text-white">Match updates</h2>
        {summary.goals.length > 0 && (
          <p className="text-xs text-amber-300">Goals: {summary.goals.join('  ·  ')}</p>
        )}
        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto text-sm" aria-label="Match log">
          {summary.log.length === 0 && <li className="text-slate-500">No events yet</li>}
          {summary.log.map((entry) => (
            <li key={entry.key}>
              <span className="text-slate-500">{formatMatchTime(entry.timeSeconds)}</span>{' '}
              {entry.text}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
