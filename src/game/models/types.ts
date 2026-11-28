/** Logical pitch size in simulation units (not metres). */
export const FIELD_LENGTH = 1050
export const FIELD_WIDTH = 680

/** x increases from the left goal to the right goal; y from the top to the bottom touchline. */
export interface Point {
  x: number
  y: number
}

export type PlayerPosition = 'GK' | 'CB' | 'LB' | 'RB' | 'DM' | 'CM' | 'AM' | 'LW' | 'RW' | 'ST'

export const PLAYER_POSITIONS: readonly PlayerPosition[] = [
  'GK',
  'CB',
  'LB',
  'RB',
  'DM',
  'CM',
  'AM',
  'LW',
  'RW',
  'ST',
]

export type PlayerAction =
  'POSITION' | 'CHASE' | 'CONTROL' | 'PASS' | 'SHOOT' | 'TACKLE' | 'INTERCEPT' | 'SUPPORT'

export interface PlayerDefinition {
  id: string
  /** Full display name, e.g. "Lionel Messi" */
  name: string
  firstName: string
  lastName: string
  position: PlayerPosition
  /** 1..100, approximate gameplay rating */
  rating: number
  /**
   * Normalized 0..1, relative to the team's attacking direction:
   * x = 0 own goal line -> 1 opponent goal line, y = 0 the team's left touchline -> 1 its right.
   */
  formationSlot: Point
}

export interface PlayerState {
  playerId: string
  teamId: string
  x: number
  y: number
  vx: number
  vy: number
  facing: number
  stamina: number
  action: PlayerAction
  cooldownSeconds: number
}

export interface TeamDefinition {
  id: string
  country: string
  shortName: string
  primaryColor: string
  secondaryColor: string
  /** Contrasting outfit colour for the goalkeeper */
  goalkeeperColor: string
  formationId: string
  /** exactly 11 */
  players: PlayerDefinition[]
}

export type BallMode = 'LOOSE' | 'CONTROLLED' | 'PASSING' | 'SHOT' | 'GOAL' | 'OUT_OF_PLAY'

export interface BallState {
  x: number
  y: number
  vx: number
  vy: number
  mode: BallMode
  ownerPlayerId?: string
  lastTouchPlayerId?: string
  lastTouchTeamId?: string
  targetX?: number
  targetY?: number
  /** Intended receiver while the ball is in PASSING mode. */
  intendedReceiverId?: string
}

export type MatchPhase = 'PRE_MATCH' | 'FIRST_HALF' | 'HALF_TIME' | 'SECOND_HALF' | 'FULL_TIME'

export interface MatchState {
  phase: MatchPhase
  isPaused: boolean
  elapsedSeconds: number
  halfDurationSeconds: number
  score: Record<string, number>
  teams: TeamDefinition[]
  players: PlayerState[]
  ball: BallState
  possessionTeamId?: string
}
