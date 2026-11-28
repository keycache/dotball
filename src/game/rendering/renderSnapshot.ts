/** Everything the renderer needs; deliberately independent of the simulation engine. */
export interface RenderPlayer {
  id: string
  name: string
  teamId: string
  x: number
  y: number
  isGoalkeeper: boolean
  fillColor: string
  strokeColor: string
}

export interface RenderSnapshot {
  players: RenderPlayer[]
  ball: { x: number; y: number; vx?: number; vy?: number }
}
