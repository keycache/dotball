import { useEffect, useMemo, useRef, useState } from 'react'
import SoccerField from '../components/SoccerField'
import StatsTable from '../components/StatsTable'
import TeamLineup from '../components/TeamLineup'
import { FORMATIONS, TEAMS } from '../data/loadTeams'
import { FixedStepLoop } from '../game/engine/FixedStepLoop'
import type { TeamStats } from '../game/engine/matchEvents'
import { Simulation, type MatchPhase } from '../game/engine/Simulation'
import { MATCH } from '../game/config/constants'

interface MatchSummary {
  scoreline: string
  stats: [TeamStats, TeamStats] | undefined
  goals: string[]
  phase: MatchPhase
  clock: string
  result: string
}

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
  scoreline: '',
  stats: undefined,
  goals: [],
  phase: 'PRE_MATCH',
  clock: '',
  result: '',
}

function createMatch(): Simulation {
  return new Simulation(TEAMS, 1, undefined, {
    halfDurationSeconds: MATCH.halfDurationSeconds,
    startInPreMatch: true,
  })
}

function describeResult(simulation: Simulation): string {
  const [a, b] = TEAMS
  const diff = simulation.score(a.id) - simulation.score(b.id)
  if (diff === 0) return 'Draw'
  return `${(diff > 0 ? a : b).country} win`
}

const PLAYER_NAMES = new Map(
  TEAMS.flatMap((t) => t.players.map((p) => [p.id, p.lastName] as const)),
)

function formatClock(seconds: number): string {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

function summarise(simulation: Simulation): MatchSummary {
  const { events } = simulation
  return {
    phase: simulation.phase,
    clock: formatClock(simulation.remainingSeconds),
    result: simulation.phase === 'FULL_TIME' ? describeResult(simulation) : '',
    scoreline: TEAMS.map((t) => `${t.shortName} ${simulation.score(t.id)}`).join(' - '),
    stats: simulation.teamStats(),
    goals: events
      .filter((e) => e.type === 'GOAL')
      .map((e) => {
        const team = TEAMS.find((t) => t.id === e.teamId)!
        return `${PLAYER_NAMES.get(e.playerId) ?? 'Unknown'} (${team.shortName}) ${formatClock(e.timeSeconds)}`
      }),
  }
}

/** Match view: both lineups beside the pitch; the simulation runs on a fixed step. */
export default function MatchScreen() {
  const [home, away] = TEAMS
  const simulationRef = useRef(createMatch())
  const pausedRef = useRef(false)
  const [paused, setPaused] = useState(false)
  const [summary, setSummary] = useState<MatchSummary>(EMPTY_SUMMARY)

  useEffect(() => {
    const id = setInterval(() => setSummary(summarise(simulationRef.current)), 250)
    return () => clearInterval(id)
  }, [])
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

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row">
      <div className="lg:w-72">
        <TeamLineup
          team={home}
          formationName={FORMATIONS[home.formationId].name}
          kickoffNote="Kicks off the first half"
        />
      </div>
      <div className="flex h-[50vh] min-h-64 flex-col gap-2 lg:h-auto lg:flex-1">
        <div className="flex justify-center gap-2">
          <button type="button" className={buttonClass} onClick={togglePause}>
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() => simulationRef.current.kickBall()}
          >
            Kick ball
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() => simulationRef.current.giveBallToNearest()}
          >
            Nearest takes ball
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              simulationRef.current = createMatch()
              pausedRef.current = false
              setPaused(false)
            }}
          >
            Restart
          </button>
        </div>
        <div className="text-center text-slate-300">
          <p className="text-sm font-semibold text-emerald-300">
            {PHASE_LABELS[summary.phase]}
            {(summary.phase === 'FIRST_HALF' || summary.phase === 'SECOND_HALF') &&
              ` · ${summary.clock}`}
          </p>
          {summary.phase === 'PRE_MATCH' && (
            <button
              type="button"
              className={buttonClass}
              onClick={() => simulationRef.current.start()}
            >
              Start match
            </button>
          )}
          {summary.phase === 'HALF_TIME' && (
            <button
              type="button"
              className={buttonClass}
              onClick={() => simulationRef.current.startSecondHalf()}
            >
              Start second half
            </button>
          )}
          {summary.phase === 'FULL_TIME' && (
            <p className="text-sm font-bold text-amber-300">Full-time: {summary.result}</p>
          )}
          <p className="text-2xl font-bold text-white" aria-label="Score">
            {summary.scoreline}
          </p>
          {summary.stats && (
            <StatsTable
              teamNames={[home.shortName, away.shortName]}
              stats={summary.stats}
              title={STATS_TITLES[summary.phase]}
            />
          )}
          {summary.goals.length > 0 && (
            <p className="text-xs text-amber-300">Goals: {summary.goals.join('  ·  ')}</p>
          )}
        </div>
        <div className="min-h-0 flex-1">
          <SoccerField getSnapshot={getSnapshot} />
        </div>
      </div>
      <div className="lg:w-72">
        <TeamLineup
          team={away}
          formationName={FORMATIONS[away.formationId].name}
          kickoffNote="Kicks off the second half"
        />
      </div>
    </div>
  )
}
