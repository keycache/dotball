import { Link } from 'react-router-dom'
import { useTournament } from '../tournament/useTournament'

export default function StartScreen() {
  const { active } = useTournament()
  const big = 'rounded-xl px-10 py-5 text-2xl font-bold text-white'
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-5xl font-extrabold text-white">Dotball</h1>
      <p className="max-w-md text-lg text-slate-300">
        A quick top-down soccer simulation. Pick two national teams, set up the line ups, then watch
        the dots play a short match on their own, or run a 16-team tournament.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Link to="/teams" className={`${big} bg-emerald-500 hover:bg-emerald-400`}>
          Quick match
        </Link>
        <Link
          to={active ? '/tournament' : '/tournament/new'}
          className={`${big} bg-sky-600 hover:bg-sky-500`}
        >
          {active ? 'Continue tournament' : 'Tournament'}
        </Link>
        <Link to="/tournament/history" className={`${big} bg-slate-600 hover:bg-slate-500`}>
          History
        </Link>
      </div>
    </section>
  )
}
