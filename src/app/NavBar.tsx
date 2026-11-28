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
    <nav aria-label="Main" className="border-b border-slate-700 bg-slate-800 px-3">
      <ul className="mx-auto flex max-w-6xl flex-wrap items-center gap-1 py-1">
        <li className="mr-2">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold text-white">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-6 w-6" />
            Dotball
          </Link>
        </li>
        {items.map((item) => (
          <li key={item.label}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `block rounded px-3 py-2 text-sm ${isActive ? 'bg-slate-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`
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
