import { Link } from 'react-router-dom'

export default function StartScreen() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-5xl font-extrabold text-white">Dotball</h1>
      <p className="max-w-md text-lg text-slate-300">
        A quick top-down soccer simulation. Pick two national teams, set up the line ups, then watch
        the dots play a short match on their own.
      </p>
      <Link
        to="/teams"
        className="rounded-xl bg-emerald-500 px-10 py-5 text-2xl font-bold text-white hover:bg-emerald-400"
      >
        Let&apos;s Play
      </Link>
    </section>
  )
}
