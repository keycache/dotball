import { Link } from 'react-router-dom'
import { findTeam } from '../../data/loadTeams'
import { HISTORY_LIMIT } from '../../tournament/storage'
import { useTournament } from './useTournament'

/** Minimal list of completed tournaments; the full read-only view comes with the history phase. */
export default function TournamentHistoryScreen() {
  const { history, clearHistory } = useTournament()
  const button = 'rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600'
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-3 text-slate-200">
      <h1 className="text-2xl font-bold text-white">Tournament history</h1>
      {history.length === 0 ? (
        <p>No completed tournaments yet.</p>
      ) : (
        <ul>
          {history.map((t, i) => (
            <li key={t.id}>
              Champion: <strong>{t.championId ? findTeam(t.championId).country : '—'}</strong>
              {i === 0 && (
                <>
                  {' '}
                  <Link to="/tournament/champion" className="text-sm underline">
                    Champion screen
                  </Link>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-slate-400">The latest {HISTORY_LIMIT} tournaments are kept.</p>
      <div className="flex gap-2">
        <Link to="/" className={button}>
          Home
        </Link>
        <button
          type="button"
          className={button}
          disabled={history.length === 0}
          onClick={() => {
            if (window.confirm('Clear all completed tournaments?')) clearHistory()
          }}
        >
          Clear history
        </button>
      </div>
    </section>
  )
}
