import { SIM } from '../config/constants'
import { toPitchPosition, type PitchSide } from '../entities/Team'
import { PITCH } from '../models/pitch'
import { closestPointOnSegment } from './PassingSystem'
import {
  FIELD_LENGTH,
  FIELD_WIDTH,
  type BallState,
  type PlayerDefinition,
  type PlayerPosition,
  type PlayerState,
  type Point,
  type TeamDefinition,
} from '../models/types'

type Role = 'GK' | 'DEF' | 'MID' | 'FWD'

export function roleOf(position: PlayerPosition): Role {
  switch (position) {
    case 'GK':
      return 'GK'
    case 'CB':
    case 'LB':
    case 'RB':
      return 'DEF'
    case 'DM':
    case 'CM':
    case 'AM':
      return 'MID'
    default:
      return 'FWD'
  }
}

/** Where a player wants to be given the ball: formation slot shifted toward the ball by role. */
export function shapeTarget(
  definition: PlayerDefinition,
  side: PitchSide,
  ball: Point,
  attacking = false,
): Point {
  const role = roleOf(definition.position)
  const slot = toPitchPosition(definition.formationSlot, side)

  if (role === 'GK') {
    const goalLineX = side === 'LEFT' ? PITCH.boundary.x : PITCH.boundary.x + PITCH.boundary.width
    const ballDepth = Math.abs(ball.x - goalLineX)
    const depth = Math.min(SIM.goalkeeperMaxDepth, 20 + ballDepth * 0.08)
    const lateral = Math.max(
      -SIM.goalkeeperLateralRange,
      Math.min(SIM.goalkeeperLateralRange, (ball.y - FIELD_WIDTH / 2) * 0.35),
    )
    return {
      x: goalLineX + (side === 'LEFT' ? depth : -depth),
      y: FIELD_WIDTH / 2 + lateral,
    }
  }

  const supportRun = attacking && role !== 'DEF' ? SIM.attackingShapeShiftX : 0
  const x = slot.x + (ball.x - FIELD_LENGTH / 2) * (SIM.shapeShiftX[role] + supportRun)
  const y = slot.y + (ball.y - slot.y) * SIM.shapeShiftY[role]
  return {
    x: Math.min(FIELD_LENGTH - 20, Math.max(20, x)),
    y: Math.min(FIELD_WIDTH - 20, Math.max(20, y)),
  }
}

/**
 * Decides each player's action and movement target. Only the nearest outfield player of each team
 * contests the ball, the second nearest supports; everyone else holds team shape.
 */
export function decideTargets(
  teams: readonly TeamDefinition[],
  players: PlayerState[],
  ball: BallState,
  sides: Record<string, PitchSide>,
  targets: Map<string, Point>,
): void {
  const definitions = new Map(teams.flatMap((t) => t.players.map((p) => [p.id, p] as const)))

  for (const team of teams) {
    const outfield = players
      .filter((p) => p.teamId === team.id && definitions.get(p.playerId)!.position !== 'GK')
      .sort(
        (a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y),
      )
    const chaserId = outfield[0]?.playerId
    const supporterId = outfield[1]?.playerId

    for (const state of players.filter((p) => p.teamId === team.id)) {
      const definition = definitions.get(state.playerId)!
      const attacking =
        ball.lastTouchTeamId === team.id && (ball.mode === 'CONTROLLED' || ball.mode === 'PASSING')
      const shape = shapeTarget(definition, sides[team.id], ball, attacking)

      if (ball.mode === 'SHOT' && definition.position === 'GK') {
        // Keeper moves to where the shot will cross the line if it is on its goal.
        const goalLineX = sides[team.id] === 'LEFT' ? 0 : FIELD_LENGTH
        if (ball.targetX === goalLineX) {
          state.action = 'INTERCEPT'
          const { yMin, yMax } = PITCH.goalMouth
          targets.set(state.playerId, {
            x: goalLineX + (goalLineX === 0 ? 15 : -15),
            y: Math.min(yMax, Math.max(yMin, ball.targetY ?? ball.y)),
          })
        } else {
          state.action = 'POSITION'
          targets.set(state.playerId, shape)
        }
      } else if (ball.mode === 'PASSING') {
        const passTarget = { x: ball.targetX ?? ball.x, y: ball.targetY ?? ball.y }
        if (state.playerId === ball.intendedReceiverId) {
          state.action = 'SUPPORT'
          targets.set(state.playerId, passTarget)
        } else if (team.id !== ball.lastTouchTeamId && state.playerId === chaserId) {
          state.action = 'INTERCEPT'
          targets.set(state.playerId, closestPointOnSegment(state, ball, passTarget))
        } else {
          state.action = 'POSITION'
          targets.set(state.playerId, shape)
        }
      } else if (ball.mode === 'CONTROLLED' && ball.ownerPlayerId === state.playerId) {
        state.action = 'CONTROL'
        const hasBall = Math.hypot(state.x - ball.x, state.y - ball.y) <= SIM.ballPickupRadius
        if (hasBall && definition.position === 'GK') {
          // A keeper holding the ball stays put until it distributes with a pass.
          targets.set(state.playerId, { x: state.x, y: state.y })
        } else if (hasBall) {
          // Dribble toward the opponent goal until a pass or shot exists.
          const attackX = sides[team.id] === 'LEFT' ? FIELD_LENGTH - 60 : 60
          targets.set(state.playerId, {
            x: attackX,
            y: FIELD_WIDTH / 2 + (state.y - FIELD_WIDTH / 2) * 0.5,
          })
        } else {
          targets.set(state.playerId, { x: ball.x, y: ball.y })
        }
      } else if (state.playerId === chaserId) {
        state.action = 'CHASE'
        targets.set(state.playerId, { x: ball.x, y: ball.y })
      } else if (state.playerId === supporterId) {
        state.action = 'SUPPORT'
        targets.set(state.playerId, {
          x: (shape.x + ball.x) / 2,
          y: (shape.y + ball.y) / 2,
        })
      } else {
        state.action = 'POSITION'
        targets.set(state.playerId, shape)
      }
    }
  }
}
