import type { TeamStats } from '../game/engine/matchEvents'

interface StatsTableProps {
  teamNames: readonly [string, string]
  stats: readonly [TeamStats, TeamStats]
  title: string
}

function rows(a: TeamStats, b: TeamStats): [string, string, string][] {
  return [
    ['Goals', String(a.goals), String(b.goals)],
    ['Possession', `${a.possessionPercent}%`, `${b.possessionPercent}%`],
    ['Shots', String(a.shots), String(b.shots)],
    ['On target', String(a.shotsOnTarget), String(b.shotsOnTarget)],
    ['Saves', String(a.saves), String(b.saves)],
    ['Passes', `${a.passesCompleted}/${a.passAttempts}`, `${b.passesCompleted}/${b.passAttempts}`],
    [
      'Tackles won',
      `${a.tackles.successful}/${a.tackles.attempted}`,
      `${b.tackles.successful}/${b.tackles.attempted}`,
    ],
    ['Interceptions', String(a.interceptions), String(b.interceptions)],
  ]
}

/** Side-by-side team statistics comparison. */
export default function StatsTable({ teamNames, stats, title }: StatsTableProps) {
  return (
    <table className="mx-auto text-xs text-slate-200" aria-label={title}>
      <caption className="pb-1 text-sm font-semibold text-emerald-300">{title}</caption>
      <thead>
        <tr>
          <th className="px-3 text-right">{teamNames[0]}</th>
          <th />
          <th className="px-3 text-left">{teamNames[1]}</th>
        </tr>
      </thead>
      <tbody>
        {rows(stats[0], stats[1]).map(([label, a, b]) => (
          <tr key={label}>
            <td className="px-3 text-right font-semibold text-white">{a}</td>
            <td className="px-2 text-center text-slate-400">{label}</td>
            <td className="px-3 text-left font-semibold text-white">{b}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
