import { Link } from 'react-router-dom'
import { findTeam } from '../../data/loadTeams'
import { HISTORY_LIMIT, storageUsage } from '../../tournament/storage'
import { describeScore } from '../../tournament/tournament'
import { formatDate } from './formatDate'
import OldestAtRiskNotice from './OldestAtRiskNotice'
import { useTournament } from './useTournament'

const formatSize = (chars: number) =>
  chars < 1024 * 100 ? `${(chars / 1024).toFixed(1)} KB` : `${(chars / 1024 / 1024).toFixed(2)} MB`

/** Completed tournaments, newest first, with storage usage and a confirmed "Clear history". */
export default function TournamentHistoryScreen() {
  const { active, history, clearHistory, storageError } = useTournament()
  const usage = storageUsage(active, history)
  const button = 'rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600'
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-3 text-slate-200">
      <h1 className="text-2xl font-bold text-white">Tournament history</h1>
      {storageError && (
        <p role="alert" className="rounded bg-amber-900 p-2 text-amber-100">
          {storageError}
        </p>
      )}
      {history.length === 0 ? (
        <p>No completed tournaments yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {history.map((t) => {
            const final = t.fixtures.find((f) => f.stage === 'FINAL')
            return (
              <li
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded bg-slate-800 p-3"
              >
                <div>
                  <div className="text-sm text-slate-400">{formatDate(t.completedAt)}</div>
                  <div>
                    Champion: <strong>{t.championId ? findTeam(t.championId).country : '—'}</strong>
                  </div>
                  {final?.result && (
                    <div className="text-sm text-slate-300">
                      Final: {findTeam(final.teamIds[0]).country} {describeScore(final.result)}{' '}
                      {findTeam(final.teamIds[1]).country}
                    </div>
                  )}
                </div>
                <Link to={`/tournament/history/${t.id}`} className={button}>
                  View tournament
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <p className="text-sm text-slate-400">
        The latest {HISTORY_LIMIT} tournaments are kept until you clear them.
      </p>
      <p className="text-sm text-slate-400" aria-label="Storage usage">
        Storage used: {formatSize(usage.chars)} (about {Math.round(usage.fraction * 100)}% of the
        browser limit).
      </p>
      {usage.nearLimit && (
        <p role="alert" className="rounded bg-amber-900 p-2 text-sm text-amber-100">
          Browser storage is nearly full. Clear history to avoid losing progress.
        </p>
      )}
      {history.length >= HISTORY_LIMIT && (
        <OldestAtRiskNotice oldest={history[history.length - 1]} />
      )}
      <div className="flex flex-wrap gap-2">
        <Link to="/" className={button}>
          Home
        </Link>
        <Link to="/tournament/new" className={button}>
          New tournament
        </Link>
        <button
          type="button"
          className={`${button} disabled:opacity-40`}
          disabled={history.length === 0}
          onClick={() => {
            if (window.confirm('Clear all completed tournaments? This cannot be undone.'))
              clearHistory()
          }}
        >
          Clear history
        </button>
      </div>
    </section>
  )
}
