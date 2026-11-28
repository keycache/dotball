import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ALL_TEAMS } from '../../data/loadTeams'
import { useFlow } from '../flow/useFlow'
import { pickRandomTeams } from '../flow/pickRandomTeams'

type Slot = 0 | 1

const SLOT_LABELS = ['Team 1', 'Team 2'] as const

export default function TeamSelectScreen() {
  const flow = useFlow()
  const navigate = useNavigate()
  const [picks, setPicks] = useState<[string | undefined, string | undefined]>(
    flow.teamIds ?? [undefined, undefined],
  )
  const ready = picks[0] !== undefined && picks[1] !== undefined

  const choose = (slot: Slot, teamId: string) => {
    const next: [string | undefined, string | undefined] = [...picks]
    next[slot] = teamId
    // The same team cannot play itself.
    if (next[1 - slot] === teamId) next[1 - slot] = undefined
    setPicks(next)
  }

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-white">Choose the teams</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {([0, 1] as const).map((slot) => (
          <div
            key={slot}
            className="rounded-lg bg-slate-800 p-3"
            role="group"
            aria-label={SLOT_LABELS[slot]}
          >
            <h2 className="mb-2 font-semibold text-slate-200">{SLOT_LABELS[slot]}</h2>
            <div className="flex flex-col gap-2">
              {ALL_TEAMS.map((team) => (
                <button
                  key={team.id}
                  type="button"
                  aria-pressed={picks[slot] === team.id}
                  className={`flex min-h-12 items-center gap-3 rounded px-3 py-3 text-left text-white ${
                    picks[slot] === team.id ? 'bg-emerald-600' : 'bg-slate-700 hover:bg-slate-600'
                  }`}
                  onClick={() => choose(slot, team.id)}
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-4 w-4 shrink-0 rounded-full border border-white/60"
                    style={{ backgroundColor: team.primaryColor }}
                  />
                  {team.country}
                </button>
              ))}
            </div>
          </div>
        ))}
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
            flow.selectTeams([picks[0]!, picks[1]!])
            navigate('/lineups')
          }}
        >
          Next: Line Ups
        </button>
      </div>
    </section>
  )
}
