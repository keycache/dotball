import { Navigate, Route, Routes } from 'react-router-dom'
import FlowProvider from './flow/FlowProvider'
import RequireStep from './flow/RequireStep'
import MatchScreen from './MatchScreen'
import LineupsScreen from './screens/LineupsScreen'
import ResultsScreen from './screens/ResultsScreen'
import StartScreen from './screens/StartScreen'
import TeamSelectScreen from './screens/TeamSelectScreen'

/** Screen flow: Start → Teams → Line ups → Match → Results. Needs a router above it. */
export default function App() {
  return (
    <FlowProvider>
      <main className="flex min-h-screen flex-col bg-slate-900 lg:h-screen">
        <Routes>
          <Route path="/" element={<StartScreen />} />
          <Route
            path="/teams"
            element={
              <RequireStep step="teams">
                <TeamSelectScreen />
              </RequireStep>
            }
          />
          <Route
            path="/lineups"
            element={
              <RequireStep step="lineups">
                <LineupsScreen />
              </RequireStep>
            }
          />
          <Route
            path="/match"
            element={
              <RequireStep step="match">
                <MatchScreen />
              </RequireStep>
            }
          />
          <Route
            path="/results"
            element={
              <RequireStep step="results">
                <ResultsScreen />
              </RequireStep>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </FlowProvider>
  )
}
