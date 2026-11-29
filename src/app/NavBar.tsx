import { Link, NavLink } from 'react-router-dom'
import { useTournament } from './tournament/useTournament'

/** Top navigation shown on every screen. */
export default function NavBar() {
  const { active } = useTournament()
  const items = [
    { label: 'Home', to: '/', end: true },
    { label: 'Quick Match', to: '/teams', end: false },
    { label: 'Tournament', to: active ? '/tournament' : '/tournament/new', end: false },
    { label: 'History', to: '/tournament/history', end: false },
  ]
  return (
    <nav aria-label="Main" className="border-b border-slate-700 bg-slate-800 px-2 sm:px-3">
      <ul className="mx-auto flex max-w-6xl flex-nowrap items-center justify-between gap-0 py-1 sm:justify-start sm:gap-1">
        <li className="shrink-0 sm:mr-2">
          <Link
            to="/"
            aria-label="Dotball"
            className="flex items-center gap-2 py-2 text-sm font-semibold text-white sm:py-0"
          >
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-6 w-6" />
            <span className="hidden sm:inline">Dotball</span>
          </Link>
        </li>
        {items.map((item) => (
          <li key={item.label} className="shrink-0">
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `block whitespace-nowrap rounded px-1.5 py-3 text-xs sm:px-3 sm:py-2 sm:text-sm ${isActive ? 'bg-slate-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
