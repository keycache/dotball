import { useRef } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { findTeam } from '../../data/loadTeams'
import { resultFromSimulation } from '../../tournament/simulateMatch'
import { bracketPosition, fixtureLabel, nextFixture } from '../../tournament/tournament'
import { MatchPlayer } from '../MatchScreen'
import { useTournament } from './useTournament'

/** Plays the next tournament fixture on the pitch and saves the result once at full-time. */
export default function TournamentMatchScreen() {
  const { active, recordResult } = useTournament()
  const navigate = useNavigate()
  const savedRef = useRef(false)
  const fixture = active ? nextFixture(active) : undefined
  if (!active || !fixture) return <Navigate to="/tournament" replace />

  const teams = [findTeam(fixture.teamIds[0]), findTeam(fixture.teamIds[1])] as const
  return (
    <MatchPlayer
      key={fixture.id}
      teams={teams}
      requireWinner={fixture.stage !== 'GROUP'}
      fixedHalfSeconds={active.halfDurationSeconds}
      heading={fixtureLabel(fixture)}
      subheading={bracketPosition(fixture)}
      destination="tournament"
      onFinished={(simulation) => {
        if (savedRef.current) return
        savedRef.current = true
        recordResult(fixture.id, resultFromSimulation(simulation, teams))
        navigate('/tournament')
      }}
    />
  )
}
