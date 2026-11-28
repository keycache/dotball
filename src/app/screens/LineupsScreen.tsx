import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import TeamLineup from '../../components/TeamLineup'
import { averageAttributes, buildLineup } from '../../data/buildLineup'
import { findTeam, FORMATIONS } from '../../data/loadTeams'
import type { TeamDefinition } from '../../game/models/types'
import { useFlow } from '../flow/useFlow'
import { HALF_DURATION_OPTIONS } from '../flow/halfDurations'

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
          {HALF_DURATION_OPTIONS.map((seconds) => (
            <option key={seconds} value={seconds}>
              {seconds} s
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-4 md:grid-cols-2">
        {lineups.map((team, i) => (
          <div key={team.id} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-200">
              <label className="flex items-center gap-2">
                {team.country} formation
                <select
                  className="rounded bg-slate-700 px-2 py-2 text-white"
                  value={team.formationId}
                  onChange={(e) => update(i as 0 | 1, e.target.value)}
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
                onClick={() => update(i as 0 | 1, team.formationId)}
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
        ))}
      </div>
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
    <p className="text-xs text-slate-300" aria-label={`${team.country} averages`}>
      Avg — ATT {avg.attack} · DEF {avg.defend} · T→A {avg.transitionToAttack} · T→D{' '}
      {avg.transitionToDefense} · BC {avg.ballControl}
      <span className="hidden text-slate-500 sm:inline">
        {' '}
        · ACC {avg.accuracy} · PAC {avg.pace} · PWR {avg.shotPower}
      </span>
    </p>
  )
}
