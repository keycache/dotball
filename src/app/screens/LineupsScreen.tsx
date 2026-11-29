import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import TeamLineup from '../../components/TeamLineup'
import Flag from '../../components/Flag'
import { ATTRIBUTE_LABELS } from '../../components/attributeLabels'
import { averageAttributes, buildLineup } from '../../data/buildLineup'
import { findTeam, FORMATIONS } from '../../data/loadTeams'
import type { TeamDefinition } from '../../game/models/types'
import { useFlow } from '../flow/useFlow'
import { HALF_OPTIONS } from '../flow/halfDurations'

type Lineups = [TeamDefinition, TeamDefinition]

/** Pick a formation per team; the XI is drawn at random from the squad and can be reshuffled. */
export default function LineupsScreen() {
  const flow = useFlow()
  const navigate = useNavigate()
  const [lineups, setLineups] = useState<Lineups>(
    () =>
      flow.lineups ??
      (flow.teamIds!.map((id) => {
        const team = findTeam(id)
        return buildLineup(team, team.formationId)
      }) as Lineups),
  )

  const [tab, setTab] = useState<0 | 1>(0)

  const update = (index: 0 | 1, formationId: string) =>
    setLineups((current) => {
      const next: Lineups = [...current]
      next[index] = buildLineup(findTeam(current[index].id), formationId)
      return next
    })

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-white">Line ups</h1>
      <label className="flex items-center gap-2 text-sm text-slate-200">
        Half length
        <select
          className="rounded bg-slate-700 px-2 py-2 text-white"
          value={flow.halfSeconds}
          onChange={(e) => flow.setHalfSeconds(Number(e.target.value))}
        >
          {HALF_OPTIONS.map((seconds) => (
            <option key={seconds} value={seconds}>
              {seconds} s
            </option>
          ))}
        </select>
      </label>
      <div role="tablist" className="flex gap-2">
        {lineups.map((team, i) => (
          <button
            key={team.id}
            type="button"
            role="tab"
            aria-selected={tab === i}
            className={`flex flex-1 items-center justify-center gap-2 rounded px-3 py-3 text-lg font-semibold ${tab === i ? 'bg-slate-600 text-white ring-2 ring-emerald-400' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
            onClick={() => setTab(i as 0 | 1)}
          >
            <Flag teamId={team.id} className="h-5 w-7" />
            {team.country}
          </button>
        ))}
      </div>
      {[lineups[tab]].map((team) => {
        const i = tab
        return (
          <div key={team.id} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-200">
              <label className="flex items-center gap-2">
                {team.country} formation
                <select
                  className="rounded bg-slate-700 px-2 py-2 text-white"
                  value={team.formationId}
                  onChange={(e) => update(i, e.target.value)}
                >
                  {Object.values(FORMATIONS).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="rounded bg-slate-700 px-3 py-2 text-white hover:bg-slate-600"
                aria-label={`Reshuffle ${team.country}`}
                onClick={() => update(i, team.formationId)}
              >
                Reshuffle
              </button>
            </div>
            <TeamLineup
              team={team}
              formationName={FORMATIONS[team.formationId].name}
              kickoffNote={i === 0 ? 'Kicks off the first half' : 'Kicks off the second half'}
              showAttributes
            />
            <AverageRow team={team} />
          </div>
        )
      })}
      <AttributeLegend />
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="rounded bg-slate-700 px-4 py-2 text-white hover:bg-slate-600"
          onClick={() => navigate('/teams')}
        >
          Back
        </button>
        <button
          type="button"
          disabled={lineups.some((t) => t.players.length !== 11)}
          className="ml-auto rounded bg-emerald-600 px-4 py-2 font-semibold text-white enabled:hover:bg-emerald-500 disabled:opacity-40"
          onClick={() => {
            flow.confirmLineups(lineups)
            navigate('/match')
          }}
        >
          Next: Start Game
        </button>
      </div>
    </section>
  )
}

function AverageRow({ team }: { team: TeamDefinition }) {
  const avg = averageAttributes(team)
  return (
    <div
      aria-label={`${team.country} averages`}
      role="group"
      className="rounded-lg bg-slate-800 p-3 text-slate-200"
    >
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Team average
      </h3>
      <dl className="grid grid-cols-4 gap-2 text-center">
        {ATTRIBUTE_LABELS.map((a) => (
          <div key={a.key} className="rounded bg-slate-900 py-1">
            <dt className="text-[11px] text-slate-400">{a.short}</dt>
            <dd className="text-base font-semibold text-white">{avg[a.key]}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function AttributeLegend() {
  return (
    <section aria-label="Attribute legend" className="rounded-lg bg-slate-800 p-4 text-slate-200">
      <h2 className="mb-2 text-sm font-semibold text-emerald-300">What the columns mean</h2>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div>
          <dt className="inline font-semibold text-white">Pos </dt>
          <dd className="inline text-slate-300">– playing position</dd>
        </div>
        <div>
          <dt className="inline font-semibold text-white">Ovr </dt>
          <dd className="inline text-slate-300">– overall rating for that position</dd>
        </div>
        {ATTRIBUTE_LABELS.map((a) => (
          <div key={a.key}>
            <dt className="inline font-semibold text-white">{a.short} </dt>
            <dd className="inline text-slate-300">
              – {a.name}: {a.description}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-slate-400">
        Attributes go from 0 to 100; higher is better. They are hidden on narrow screens.
      </p>
    </section>
  )
}
