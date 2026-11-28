import { ATTRIBUTE_KEYS, type TeamDefinition } from '../game/models/types'

interface TeamLineupProps {
  team: TeamDefinition
  formationName: string
  kickoffNote: string
  /** Show the five attributes (ATT · DEF · T→A · T→D · BC) beside each overall rating. */
  showAttributes?: boolean
}

export default function TeamLineup({
  team,
  formationName,
  kickoffNote,
  showAttributes = false,
}: TeamLineupProps) {
  return (
    <section
      aria-label={`${team.country} lineup`}
      style={
        {
          '--team-primary': team.primaryColor,
          '--team-secondary': team.secondaryColor,
        } as React.CSSProperties
      }
      className="rounded-lg bg-slate-800 p-3 text-slate-100"
    >
      <header className="mb-2 flex items-center gap-2 border-b-2 border-(--team-primary) pb-2">
        <span
          aria-hidden="true"
          className="h-4 w-4 rounded-full border-2 border-(--team-secondary) bg-(--team-primary)"
        />
        <h2 className="text-lg font-semibold">{team.country}</h2>
        <span className="ml-auto text-sm text-slate-300">{formationName}</span>
      </header>
      <p className="mb-2 text-xs text-slate-400">{kickoffNote}</p>
      <ul className="space-y-1">
        {team.players.map((player) => (
          <li key={player.id} className="flex items-center gap-2 text-sm">
            <span className="w-8 rounded bg-slate-700 px-1 text-center text-xs font-semibold">
              {player.position}
            </span>
            <span className="flex-1 truncate">{player.name}</span>
            {showAttributes && (
              <span
                className="hidden text-xs tabular-nums text-slate-400 sm:inline"
                title="Attack / Defend / Transition to attack / Transition to defense / Ball control / Accuracy / Pace / Shot power"
              >
                {ATTRIBUTE_KEYS.map((key) => player.attributes[key]).join(' · ')}
              </span>
            )}
            <span className="tabular-nums text-slate-300" title="Approximate gameplay rating">
              {player.rating}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
