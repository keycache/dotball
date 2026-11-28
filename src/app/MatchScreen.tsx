import { useMemo } from 'react'
import SoccerField from '../components/SoccerField'
import TeamLineup from '../components/TeamLineup'
import { FORMATIONS, TEAMS } from '../data/loadTeams'
import { createKickoffSetup } from '../game/entities/Team'
import { buildRenderSnapshot } from '../game/rendering/buildRenderSnapshot'

/** Pre-match view: both lineups beside the pitch, with players in first-half kickoff positions. */
export default function MatchScreen() {
  const [home, away] = TEAMS
  const getSnapshot = useMemo(() => {
    const setup = createKickoffSetup(TEAMS, 1)
    const snapshot = buildRenderSnapshot(TEAMS, setup.players, setup.ball)
    return () => snapshot
  }, [])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row">
      <div className="lg:w-72">
        <TeamLineup
          team={home}
          formationName={FORMATIONS[home.formationId].name}
          kickoffNote="Kicks off the first half"
        />
      </div>
      <div className="h-[50vh] min-h-64 lg:h-auto lg:flex-1">
        <SoccerField getSnapshot={getSnapshot} />
      </div>
      <div className="lg:w-72">
        <TeamLineup
          team={away}
          formationName={FORMATIONS[away.formationId].name}
          kickoffNote="Kicks off the second half"
        />
      </div>
    </div>
  )
}
