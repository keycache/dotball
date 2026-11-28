import { useNavigate } from 'react-router-dom'
import { useFlow } from '../flow/useFlow'

/** Placeholder for the results screen; the full statistics arrive with the results phase. */
export default function ResultsScreen() {
  const flow = useFlow()
  const navigate = useNavigate()

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-white">Results</h1>
      <div className="flex gap-2">
        <button
          type="button"
          className="rounded bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-500"
          onClick={() => {
            flow.playAgain()
            navigate('/match')
          }}
        >
          Play again
        </button>
        <button
          type="button"
          className="rounded bg-slate-700 px-4 py-2 text-white hover:bg-slate-600"
          onClick={() => {
            flow.reset()
            navigate('/')
          }}
        >
          New match
        </button>
      </div>
    </section>
  )
}
