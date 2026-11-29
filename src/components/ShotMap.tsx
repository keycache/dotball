import type { ShotPoint } from '../game/engine/matchReport'

interface ShotMapProps {
  shots: readonly ShotPoint[]
  teams: readonly [
    { id: string; shortName: string; primaryColor: string },
    { id: string; shortName: string; primaryColor: string },
  ]
}

const OUTCOME_FILL = { GOAL: '#fbbf24', SAVED: '#60a5fa', MISSED: '#94a3b8' } as const

/** Attacking half of a pitch with the goal on the right; every shot is plotted from its origin. */
export default function ShotMap({ shots, teams }: ShotMapProps) {
  return (
    <div>
      <svg
        viewBox="0 0 100 68"
        className="w-full rounded bg-emerald-800"
        role="img"
        aria-label="Shot map"
      >
        <rect x="1" y="1" width="98" height="66" fill="none" stroke="white" strokeWidth="0.5" />
        <rect x="83" y="14" width="16" height="40" fill="none" stroke="white" strokeWidth="0.5" />
        <rect x="93" y="25" width="6" height="18" fill="none" stroke="white" strokeWidth="0.5" />
        {shots.map((shot, i) => {
          const team = teams.find((t) => t.id === shot.teamId)!
          return (
            <circle
              key={i}
              cx={Math.max(1, 99 - shot.x * 98 * 2)}
              cy={1 + shot.y * 66}
              r={shot.outcome === 'GOAL' ? 2.2 : 1.6}
              fill={OUTCOME_FILL[shot.outcome]}
              stroke={team.primaryColor}
              strokeWidth="0.8"
            >
              <title>{`${team.shortName} · ${shot.outcome.toLowerCase()}`}</title>
            </circle>
          )
        })}
      </svg>
      <div className="mt-2 flex flex-col gap-2 text-sm text-slate-200">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="font-semibold text-slate-300">Team (outline):</span>
          {teams.map((t) => (
            <span key={t.id} className="flex items-center gap-2">
              <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
                <circle cx="10" cy="10" r="6" fill="none" stroke={t.primaryColor} strokeWidth="3" />
              </svg>
              {t.shortName}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="font-semibold text-slate-300">Shot result (fill):</span>
          {(
            [
              ['GOAL', 'Goal'],
              ['SAVED', 'Saved'],
              ['MISSED', 'Missed'],
            ] as const
          ).map(([outcome, label]) => (
            <span key={outcome} className="flex items-center gap-2">
              <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
                <circle cx="10" cy="10" r="6" fill={OUTCOME_FILL[outcome]} />
              </svg>
              {label}
            </span>
          ))}
        </div>
        <p className="text-xs text-slate-400">Both teams are drawn attacking the right goal.</p>
      </div>
    </div>
  )
}
