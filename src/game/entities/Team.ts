import { PITCH } from '../models/pitch'
import {
  FIELD_LENGTH,
  FIELD_WIDTH,
  type BallState,
  type PlayerState,
  type Point,
  type TeamDefinition,
} from '../models/types'

/** The goal a team defends. */
export type PitchSide = 'LEFT' | 'RIGHT'

export type Half = 1 | 2

/** Slot depths describe the full tactical shape; at kickoff the shape is squeezed into the own half. */
export const KICKOFF_DEPTH_SCALE = 0.72
/** Gap kept between opposing players and the centre circle at kickoff. */
export const KICKOFF_CIRCLE_MARGIN = 10
/** The kickoff taker stands this far behind the ball. */
export const KICKOFF_TAKER_OFFSET = 10

export function oppositeSide(side: PitchSide): PitchSide {
  return side === 'LEFT' ? 'RIGHT' : 'LEFT'
}

/**
 * Argentina (first team) defends the left goal in the first half; sides swap for the second half.
 */
export function defendingSides(
  teams: readonly [TeamDefinition, TeamDefinition],
  half: Half,
): Record<string, PitchSide> {
  const [first, second] = teams
  return half === 1
    ? { [first.id]: 'LEFT', [second.id]: 'RIGHT' }
    : { [first.id]: 'RIGHT', [second.id]: 'LEFT' }
}

/** Argentina takes the first-half kickoff; Spain takes the second-half kickoff. */
export function kickoffTeamForHalf(teams: readonly [TeamDefinition, TeamDefinition], half: Half) {
  return half === 1 ? teams[0] : teams[1]
}

/**
 * Converts a team-relative formation point (x: own goal -> opponent goal, y: team's left -> right)
 * into pitch coordinates. A team defending the right goal is the same shape rotated 180 degrees,
 * which keeps its left flank on its own left-hand side.
 */
export function toPitchPosition(slot: Point, defendingSide: PitchSide): Point {
  return defendingSide === 'LEFT'
    ? { x: slot.x * FIELD_LENGTH, y: slot.y * FIELD_WIDTH }
    : { x: (1 - slot.x) * FIELD_LENGTH, y: (1 - slot.y) * FIELD_WIDTH }
}

function toKickoffPitchPosition(slot: Point, defendingSide: PitchSide): Point {
  return toPitchPosition({ x: slot.x * KICKOFF_DEPTH_SCALE, y: slot.y }, defendingSide)
}

export interface KickoffSetup {
  players: PlayerState[]
  ball: BallState
  possessionTeamId: string
}

/**
 * Places both teams in their kickoff positions for the given half and gives possession to the
 * kicking team's most advanced player, who stands just behind the ball on the centre spot.
 * Opponents are kept outside the centre circle.
 */
export function createKickoffSetup(
  teams: readonly [TeamDefinition, TeamDefinition],
  half: Half,
  kickoffTeamId: string = kickoffTeamForHalf(teams, half).id,
): KickoffSetup {
  const sides = defendingSides(teams, half)
  const centre = PITCH.centreSpot
  const keepOut = PITCH.centreCircleRadius + KICKOFF_CIRCLE_MARGIN

  const kickoffTeam = teams.find((team) => team.id === kickoffTeamId)
  if (!kickoffTeam) throw new Error(`Unknown kickoff team "${kickoffTeamId}"`)
  const taker = kickoffTeam.players.reduce((best, candidate) =>
    candidate.formationSlot.x > best.formationSlot.x ? candidate : best,
  )

  const players: PlayerState[] = teams.flatMap((team) => {
    const side = sides[team.id]
    const facing = side === 'LEFT' ? 0 : Math.PI
    return team.players.map((player): PlayerState => {
      let position = toKickoffPitchPosition(player.formationSlot, side)

      if (team.id === kickoffTeamId) {
        if (player.id === taker.id) {
          position = {
            x: centre.x + (side === 'LEFT' ? -1 : 1) * KICKOFF_TAKER_OFFSET,
            y: centre.y,
          }
        }
      } else {
        const dx = position.x - centre.x
        const dy = position.y - centre.y
        const distance = Math.hypot(dx, dy)
        if (distance < keepOut) {
          const scale = keepOut / (distance || 1)
          position =
            distance === 0
              ? { x: centre.x + (side === 'LEFT' ? -keepOut : keepOut), y: centre.y }
              : { x: centre.x + dx * scale, y: centre.y + dy * scale }
        }
      }

      return {
        playerId: player.id,
        teamId: team.id,
        x: position.x,
        y: position.y,
        vx: 0,
        vy: 0,
        facing,
        stamina: 100,
        action: player.id === taker.id ? 'CONTROL' : 'POSITION',
        cooldownSeconds: 0,
      }
    })
  })

  return {
    players,
    ball: {
      x: centre.x,
      y: centre.y,
      vx: 0,
      vy: 0,
      mode: 'CONTROLLED',
      ownerPlayerId: taker.id,
      lastTouchPlayerId: taker.id,
      lastTouchTeamId: kickoffTeamId,
    },
    possessionTeamId: kickoffTeamId,
  }
}
