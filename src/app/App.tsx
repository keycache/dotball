import SoccerField from '../components/SoccerField'
import { createDemoSnapshot } from '../game/rendering/demoScene'

const demoSnapshot = createDemoSnapshot()
const getDemoSnapshot = () => demoSnapshot

export default function App() {
  return (
    <main className="flex h-screen flex-col bg-slate-900">
      <h1 className="py-3 text-center text-3xl font-bold text-white">Hello Dotball</h1>
      <div className="min-h-0 flex-1">
        <SoccerField getSnapshot={getDemoSnapshot} />
      </div>
    </main>
  )
}
