import { useEffect, useMemo, useRef, useState } from 'react'
import SoccerField from '../components/SoccerField'
import TeamLineup from '../components/TeamLineup'
import { FORMATIONS, TEAMS } from '../data/loadTeams'
import { FixedStepLoop } from '../game/engine/FixedStepLoop'
import { computePassStats } from '../game/engine/matchEvents'
import { Simulation } from '../game/engine/Simulation'

/** Match view: both lineups beside the pitch; the simulation runs on a fixed step. */
export default function MatchScreen() {
  const [home, away] = TEAMS
  const simulationRef = useRef(new Simulation(TEAMS, 1))
  const pausedRef = useRef(false)
  const [paused, setPaused] = useState(false)
  const [passSummary, setPassSummary] = useState('')

  useEffect(() => {
    const id = setInterval(() => {
      const { events } = simulationRef.current
      setPassSummary(
        TEAMS.map((team) => {
          const s = computePassStats(events, team.id)
          return `${team.shortName} ${s.completed}/${s.attempts} passes, ${s.intercepted} intercepted`
        }).join('  |  '),
      )
    }, 500)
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
        <p className="text-center text-xs text-slate-300">{passSummary}</p>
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
