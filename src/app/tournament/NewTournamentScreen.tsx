import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ALL_TEAMS, findTeam } from '../../data/loadTeams'
import Flag from '../../components/Flag'
import { createRandom } from '../../game/engine/random'
import { DEFAULT_TOURNAMENT_HALF_SECONDS, createTournament } from '../../tournament/tournament'
import { HALF_OPTIONS } from '../flow/halfDurations'
import { useTournament } from './useTournament'

const newDraw = (half: number) =>
  createTournament(ALL_TEAMS, createRandom(Math.floor(Math.random() * 2 ** 31)), half)

export default function NewTournamentScreen() {
  const { active, startTournament, restartTournament, storageError } = useTournament()
  const navigate = useNavigate()
  const [half, setHalf] = useState<number>(DEFAULT_TOURNAMENT_HALF_SECONDS)
  const [draw, setDraw] = useState(() => newDraw(DEFAULT_TOURNAMENT_HALF_SECONDS))
  const button = 'rounded bg-slate-700 px-5 py-3 text-lg text-white hover:bg-slate-600'
  const primary =
    'rounded bg-emerald-500 px-8 py-3 text-xl font-bold text-white hover:bg-emerald-400'

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 text-lg text-slate-200">
      <h1 className="text-4xl font-bold text-white">New tournament</h1>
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
      <label className="flex items-center gap-3">
        Half length
        <select
          className="rounded bg-slate-700 px-3 py-2"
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
      <div className="grid gap-4 sm:grid-cols-2">
        {draw.groups.map((group) => (
          <div key={group.name} className="rounded-lg bg-slate-800 p-5">
            <h2 className="mb-3 text-xl font-semibold text-white">Group {group.name}</h2>
            <ul className="flex flex-col gap-3">
              {group.teamIds.map((id) => (
                <li key={id} className="flex items-center gap-3">
                  <Flag teamId={id} className="h-6 w-9" />
                  {findTeam(id).country}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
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
