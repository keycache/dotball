import { useEffect, useMemo, useRef, useState } from 'react'
import SoccerField from '../components/SoccerField'
import TeamLineup from '../components/TeamLineup'
import { FORMATIONS, TEAMS } from '../data/loadTeams'
import { FixedStepLoop } from '../game/engine/FixedStepLoop'
import { computePassStats, computeShotStats } from '../game/engine/matchEvents'
import { Simulation } from '../game/engine/Simulation'

interface MatchSummary {
  scoreline: string
  stats: string[]
  goals: string[]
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
    scoreline: TEAMS.map((t) => `${t.shortName} ${simulation.score(t.id)}`).join(' - '),
    stats: TEAMS.map((team) => {
      const pass = computePassStats(events, team.id)
      const shot = computeShotStats(events, team.id)
      return `${team.shortName}: passes ${pass.completed}/${pass.attempts}, intercepted ${pass.intercepted}, shots ${shot.shots} (${shot.onTarget} on target, ${shot.saved} saved)`
    }),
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
  const simulationRef = useRef(new Simulation(TEAMS, 1))
  const pausedRef = useRef(false)
  const [paused, setPaused] = useState(false)
  const [summary, setSummary] = useState<MatchSummary>({ scoreline: '', stats: [], goals: [] })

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
              simulationRef.current = new Simulation(TEAMS, 1)
            }}
          >
            Reset
          </button>
        </div>
        <div className="text-center text-slate-300">
          <p className="text-2xl font-bold text-white" aria-label="Score">
            {summary.scoreline}
          </p>
          {summary.stats.map((line) => (
            <p key={line} className="text-xs">
              {line}
            </p>
          ))}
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
