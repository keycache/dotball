import { useNavigate } from 'react-router-dom'
import TeamLineup from '../../components/TeamLineup'
import { FORMATIONS, TEAMS } from '../../data/loadTeams'
import { useFlow } from '../flow/useFlow'

/** Shows each chosen team's line up; formation choice and random picks arrive with the squads. */
export default function LineupsScreen() {
  const flow = useFlow()
  const navigate = useNavigate()
  const teams = flow.teamIds!.map((id) => TEAMS.find((t) => t.id === id)!)

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-white">Line ups</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {teams.map((team, i) => (
          <TeamLineup
            key={team.id}
            team={team}
            formationName={FORMATIONS[team.formationId].name}
            kickoffNote={i === 0 ? 'Kicks off the first half' : 'Kicks off the second half'}
          />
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
          className="ml-auto rounded bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-500"
          onClick={() => {
            flow.confirmLineups()
            navigate('/match')
          }}
        >
          Next: Start Game
        </button>
      </div>
    </section>
  )
}
