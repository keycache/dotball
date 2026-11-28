import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ALL_TEAMS, findTeam } from '../../data/loadTeams'
import { createRandom } from '../../game/engine/random'
import { DEFAULT_TOURNAMENT_HALF_SECONDS, createTournament } from '../../tournament/tournament'
import { useTournament } from './useTournament'

const HALF_OPTIONS = [30, 60, 90, 120] as const

const newDraw = (half: number) =>
  createTournament(ALL_TEAMS, createRandom(Math.floor(Math.random() * 2 ** 31)), half)

export default function NewTournamentScreen() {
  const { active, startTournament, restartTournament, storageError } = useTournament()
  const navigate = useNavigate()
  const [half, setHalf] = useState<number>(DEFAULT_TOURNAMENT_HALF_SECONDS)
  const [draw, setDraw] = useState(() => newDraw(DEFAULT_TOURNAMENT_HALF_SECONDS))
  const button = 'rounded bg-slate-700 px-4 py-2 text-white hover:bg-slate-600'
  const primary =
    'rounded bg-emerald-500 px-6 py-3 text-lg font-bold text-white hover:bg-emerald-400'

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 text-slate-200">
      <h1 className="text-3xl font-bold text-white">New tournament</h1>
      {storageError && (
        <p role="alert" className="rounded bg-amber-900 p-2 text-amber-100">
          {storageError}
        </p>
      )}
      {active && (
        <div className="flex flex-wrap items-center gap-3 rounded bg-slate-800 p-3">
          <span>A tournament is in progress.</span>
          <button type="button" className={button} onClick={() => navigate('/tournament')}>
            Continue
          </button>
          <button
            type="button"
            className={button}
            onClick={() => {
              if (window.confirm('Discard the tournament in progress?')) restartTournament()
            }}
          >
            Restart
          </button>
        </div>
      )}
      <label className="flex items-center gap-2">
        Half length
        <select
          className="rounded bg-slate-700 p-1"
          value={half}
          onChange={(e) => {
            const value = Number(e.target.value)
            setHalf(value)
            setDraw((d) => ({ ...d, halfDurationSeconds: value }))
          }}
        >
          {HALF_OPTIONS.map((seconds) => (
            <option key={seconds} value={seconds}>
              {seconds} s
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        {draw.groups.map((group) => (
          <div key={group.name} className="rounded bg-slate-800 p-3">
            <h2 className="mb-1 font-semibold text-white">Group {group.name}</h2>
            <ul>
              {group.teamIds.map((id) => (
                <li key={id}>{findTeam(id).country}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={button} onClick={() => setDraw(newDraw(half))}>
          Redraw
        </button>
        <button
          type="button"
          className={primary}
          onClick={() => {
            if (
              active &&
              !window.confirm('Starting a new tournament discards the one in progress.')
            )
              return
            startTournament(draw)
            navigate('/tournament')
          }}
        >
          Start tournament
        </button>
        <Link to="/" className={button}>
          Back
        </Link>
      </div>
    </section>
  )
}
