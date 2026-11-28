import { Navigate, Route, Routes } from 'react-router-dom'
import FlowProvider from './flow/FlowProvider'
import RequireStep from './flow/RequireStep'
import NavBar from './NavBar'
import MatchScreen from './MatchScreen'
import LineupsScreen from './screens/LineupsScreen'
import ResultsScreen from './screens/ResultsScreen'
import StartScreen from './screens/StartScreen'
import TeamSelectScreen from './screens/TeamSelectScreen'
import NewTournamentScreen from './tournament/NewTournamentScreen'
import TournamentHistoryScreen from './tournament/TournamentHistoryScreen'
import TournamentHistoryDetailScreen from './tournament/TournamentHistoryDetailScreen'
import TournamentMatchReportScreen from './tournament/TournamentMatchReportScreen'
import ChampionScreen from './tournament/ChampionScreen'
import TournamentHubScreen from './tournament/TournamentHubScreen'
import TournamentMatchScreen from './tournament/TournamentMatchScreen'
import TournamentProvider from './tournament/TournamentProvider'

/**
 * Quick match flow: Start → Teams → Line ups → Match → Results. Tournament: Start → New → Hub.
 * Needs a router above it.
 */
export default function App() {
  return (
    <TournamentProvider>
      <FlowProvider>
        <div className="flex min-h-screen flex-col bg-slate-900">
          <NavBar />
          <main className="flex flex-1 flex-col">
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
              <Route path="/tournament" element={<TournamentHubScreen />} />
              <Route path="/tournament/match" element={<TournamentMatchScreen />} />
              <Route path="/tournament/new" element={<NewTournamentScreen />} />
              <Route path="/tournament/history" element={<TournamentHistoryScreen />} />
              <Route path="/tournament/history/:id" element={<TournamentHistoryDetailScreen />} />
              <Route
                path="/tournament/history/:id/match/:fixtureId"
                element={<TournamentMatchReportScreen />}
              />
              <Route
                path="/tournament/report/:fixtureId"
                element={<TournamentMatchReportScreen />}
              />
              <Route path="/tournament/champion" element={<ChampionScreen />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </FlowProvider>
    </TournamentProvider>
  )
}
