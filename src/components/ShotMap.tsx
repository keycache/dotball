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
      <p className="mt-1 text-xs text-slate-400">
        Goals gold · saved blue · missed grey. Outline shows the team (
        {teams.map((t) => t.shortName).join(' / ')}); both teams are drawn attacking the right goal.
      </p>
    </div>
  )
}
