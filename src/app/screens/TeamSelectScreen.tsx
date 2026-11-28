import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ALL_TEAMS } from '../../data/loadTeams'
import { useFlow } from '../flow/useFlow'
import { pickRandomTeams } from '../flow/pickRandomTeams'

/** Pick any two teams from one grid; the first pick is team 1 (home), the second is team 2. */
export default function TeamSelectScreen() {
  const flow = useFlow()
  const navigate = useNavigate()
  const [picks, setPicks] = useState<string[]>(flow.teamIds ?? [])
  const ready = picks.length === 2

  const toggle = (teamId: string) =>
    setPicks((current) => {
      if (current.includes(teamId)) return current.filter((id) => id !== teamId)
      // A third pick replaces the second one.
      return current.length < 2 ? [...current, teamId] : [current[0], teamId]
    })

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-white">Choose the teams</h1>
      <p className="text-sm text-slate-300">
        Select two teams. The first one picked is team 1 and the second is team 2.
      </p>
      <div role="group" aria-label="Teams" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ALL_TEAMS.map((team) => {
          const position = picks.indexOf(team.id)
          return (
            <button
              key={team.id}
              type="button"
              aria-pressed={position >= 0}
              className={`flex min-h-12 items-center gap-2 rounded px-3 py-3 text-left text-white ${
                position >= 0 ? 'bg-emerald-600' : 'bg-slate-700 hover:bg-slate-600'
              }`}
              onClick={() => toggle(team.id)}
            >
              <span
                aria-hidden="true"
                className="inline-block h-4 w-4 shrink-0 rounded-full border border-white/60"
                style={{ backgroundColor: team.primaryColor }}
              />
              <span className="flex-1">{team.country}</span>
              {position >= 0 && (
                <span
                  aria-label={`Team ${position + 1}`}
                  className="rounded-full bg-white px-2 text-xs font-bold text-emerald-700"
                >
                  {position + 1}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="rounded bg-slate-700 px-4 py-2 text-white hover:bg-slate-600"
          onClick={() => navigate('/')}
        >
          Back
        </button>
        <button
          type="button"
          className="rounded bg-slate-700 px-4 py-2 text-white hover:bg-slate-600"
          onClick={() => setPicks(pickRandomTeams(ALL_TEAMS.map((t) => t.id)))}
        >
          Random teams
        </button>
        <button
          type="button"
          disabled={!ready}
          className="ml-auto rounded bg-emerald-600 px-4 py-2 font-semibold text-white enabled:hover:bg-emerald-500 disabled:opacity-40"
          onClick={() => {
            if (!ready) return
            flow.selectTeams([picks[0], picks[1]])
            navigate('/lineups')
          }}
        >
          Next: Line Ups
        </button>
      </div>
    </section>
  )
}
