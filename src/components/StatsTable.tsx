import type { TeamStats } from '../game/engine/matchEvents'

interface StatsTableProps {
  teamNames: readonly [string, string]
  stats: readonly [TeamStats, TeamStats]
  title: string
  /** Leave out the possession row when it was not recorded. */
  hidePossession?: boolean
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
export default function StatsTable({ teamNames, stats, title, hidePossession }: StatsTableProps) {
  return (
    <table className="w-full text-base text-slate-200" aria-label={title}>
      <caption className="pb-2 text-lg font-semibold text-emerald-300">{title}</caption>
      <thead>
        <tr>
          <th className="w-1/4 py-1 text-right">{teamNames[0]}</th>
          <th />
          <th className="w-1/4 py-1 text-left">{teamNames[1]}</th>
        </tr>
      </thead>
      <tbody>
        {rows(stats[0], stats[1])
          .filter(([label]) => !(hidePossession && label === 'Possession'))
          .map(([label, a, b]) => (
            <tr key={label} className="border-t border-slate-700">
              <td className="py-1.5 pr-2 text-right text-lg font-semibold text-white tabular-nums">
                {a}
              </td>
              <td className="px-2 text-center text-sm text-slate-400">{label}</td>
              <td className="py-1.5 pl-2 text-left text-lg font-semibold text-white tabular-nums">
                {b}
              </td>
            </tr>
          ))}
      </tbody>
    </table>
  )
}
