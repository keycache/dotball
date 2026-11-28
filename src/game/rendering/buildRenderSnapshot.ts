import type { BallState, PlayerState, TeamDefinition } from '../models/types'
import { formatPlayerLabel } from './playerLabel'
import type { RenderPlayer, RenderSnapshot } from './renderSnapshot'

/** Maps match data to what the renderer draws; used for both the lineup preview and live play. */
export function buildRenderSnapshot(
  teams: readonly TeamDefinition[],
  players: readonly PlayerState[],
  ball: Pick<BallState, 'x' | 'y'> & Partial<Pick<BallState, 'vx' | 'vy'>>,
): RenderSnapshot {
  const definitions = new Map(
    teams.flatMap((team) => team.players.map((player) => [player.id, { team, player }] as const)),
  )

  const renderPlayers = players.map((state): RenderPlayer => {
    const entry = definitions.get(state.playerId)
    if (!entry) throw new Error(`No definition for player "${state.playerId}"`)
    const { team, player } = entry
    const isGoalkeeper = player.position === 'GK'
    return {
      id: player.id,
      name: formatPlayerLabel(player.firstName, player.lastName),
      teamId: team.id,
      x: state.x,
      y: state.y,
      isGoalkeeper,
      fillColor: isGoalkeeper ? team.goalkeeperColor : team.primaryColor,
      strokeColor: team.secondaryColor,
    }
  })

  return {
    players: renderPlayers,
    ball: { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy },
  }
}
