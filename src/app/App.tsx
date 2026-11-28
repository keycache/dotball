import MatchScreen from './MatchScreen'

export default function App() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-900 lg:h-screen">
      <h1 className="py-3 text-center text-3xl font-bold text-white">Hello Dotball</h1>
      <MatchScreen />
    </main>
  )
}
