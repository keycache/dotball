import type { PlayerPosition } from './types'

export interface FormationSlot {
  id: string
  position: PlayerPosition
  /** Normalized 0..1, own goal line -> opponent goal line */
  x: number
  /** Normalized 0..1, the team's left touchline -> its right touchline */
  y: number
}

export interface FormationDefinition {
  id: string
  name: string
  /** One goalkeeper plus ten outfield slots */
  slots: FormationSlot[]
}
