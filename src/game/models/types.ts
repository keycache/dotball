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

export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'FWD'

export const POSITION_GROUP: Record<PlayerPosition, PositionGroup> = {
  GK: 'GK',
  CB: 'DEF',
  LB: 'DEF',
  RB: 'DEF',
  DM: 'MID',
  CM: 'MID',
  AM: 'MID',
  LW: 'FWD',
  RW: 'FWD',
  ST: 'FWD',
}

/** Each 1..100. Used to resolve contests when several players converge on the ball. */
export interface PlayerAttributes {
  /** In possession (attack). */
  attack: number
  /** Out of possession (defend). */
  defend: number
  transitionToAttack: number
  transitionToDefense: number
  ballControl: number
  /** Ball placement: aim of passes, shots and penalties. */
  accuracy: number
  /** Running speed: top speed and ball chase. */
  pace: number
  /** Speed of passes, shots and penalties. */
  shotPower: number
}

export const ATTRIBUTE_KEYS = [
  'attack',
  'defend',
  'transitionToAttack',
  'transitionToDefense',
  'ballControl',
  'accuracy',
  'pace',
  'shotPower',
] as const satisfies readonly (keyof PlayerAttributes)[]

/** How much each attribute counts towards a player's overall rating, by position group. */
const OVERALL_WEIGHTS: Record<PositionGroup, PlayerAttributes> = {
  GK: {
    attack: 0,
    defend: 0.55,
    transitionToAttack: 0,
    transitionToDefense: 0.2,
    ballControl: 0.1,
    accuracy: 0.1,
    pace: 0.05,
    shotPower: 0,
  },
  DEF: {
    attack: 0.08,
    defend: 0.35,
    transitionToAttack: 0.12,
    transitionToDefense: 0.17,
    ballControl: 0.12,
    accuracy: 0.05,
    pace: 0.08,
    shotPower: 0.03,
  },
  MID: {
    attack: 0.15,
    defend: 0.15,
    transitionToAttack: 0.15,
    transitionToDefense: 0.15,
    ballControl: 0.15,
    accuracy: 0.1,
    pace: 0.08,
    shotPower: 0.07,
  },
  FWD: {
    attack: 0.33,
    defend: 0.08,
    transitionToAttack: 0.2,
    transitionToDefense: 0.04,
    ballControl: 0.15,
    accuracy: 0.06,
    pace: 0.1,
    shotPower: 0.04,
  },
}

/** Position-weighted mean of the attributes, rounded to an integer. */
export function overallRating(position: PlayerPosition, attributes: PlayerAttributes): number {
  const weights = OVERALL_WEIGHTS[POSITION_GROUP[position]]
  return Math.round(ATTRIBUTE_KEYS.reduce((sum, key) => sum + attributes[key] * weights[key], 0))
}

/** How good a player is on the ball: drives passing, shooting and holding off tackles. */
export function possessionQuality(attributes: PlayerAttributes): number {
  return (attributes.attack + attributes.ballControl) / 2
}

/** How well a player places a pass or shot: on-the-ball skill blended with accuracy. */
export function placementQuality(attributes: PlayerAttributes): number {
  return (possessionQuality(attributes) + attributes.accuracy) / 2
}

export type PlayerAction =
  'POSITION' | 'CHASE' | 'CONTROL' | 'PASS' | 'SHOOT' | 'TACKLE' | 'INTERCEPT' | 'SUPPORT'

export interface PlayerDefinition {
  id: string
  /** Full display name, e.g. "Lionel Messi" */
  name: string
  firstName: string
  lastName: string
  position: PlayerPosition
  group: PositionGroup
  attributes: PlayerAttributes
  /** 1..100 overall: the position-weighted mean of the attributes. Drives the simulation. */
  rating: number
  /**
   * Normalized 0..1, relative to the team's attacking direction:
   * x = 0 own goal line -> 1 opponent goal line, y = 0 the team's left touchline -> 1 its right.
   * Squad players outside the default XI hold a neutral placeholder until placed in a formation.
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
  /** The default starting XI: exactly 11 */
  players: PlayerDefinition[]
  /** The whole squad (18..23), including the default XI. */
  squad: PlayerDefinition[]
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

export type MatchPhase =
  | 'PRE_MATCH'
  | 'FIRST_HALF'
  | 'HALF_TIME'
  | 'SECOND_HALF'
  | 'EXTRA_TIME_BREAK'
  | 'EXTRA_TIME_1'
  | 'EXTRA_TIME_HALF_TIME'
  | 'EXTRA_TIME_2'
  | 'PENALTIES'
  | 'FULL_TIME'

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
