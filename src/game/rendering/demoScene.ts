import { PITCH } from '../models/pitch'
import { FIELD_LENGTH, FIELD_WIDTH } from '../models/types'
import { formatPlayerLabel } from './playerLabel'
import type { RenderPlayer, RenderSnapshot } from './renderSnapshot'

interface DemoSlot {
  firstName: string
  lastName: string
  isGoalkeeper?: boolean
  /** 0 = own goal line, 1 = halfway line */
  depth: number
  /** 0..1 across the pitch */
  lateral: number
}

interface DemoTeam {
  id: string
  fillColor: string
  strokeColor: string
  goalkeeperFill: string
  slots: DemoSlot[]
  /** The team defending the left goal starts on the left half. */
  side: 'left' | 'right'
}

// Static placeholder lineups so the renderer can be exercised before rosters exist (Phase 2).
const DEMO_TEAMS: DemoTeam[] = [
  {
    id: 'arg',
    side: 'left',
    fillColor: '#75aadb',
    strokeColor: '#ffffff',
    goalkeeperFill: '#f59e0b',
    slots: [
      {
        firstName: 'Emiliano',
        lastName: 'Martínez',
        isGoalkeeper: true,
        depth: 0.05,
        lateral: 0.5,
      },
      { firstName: 'Nicolás', lastName: 'Tagliafico', depth: 0.38, lateral: 0.12 },
      { firstName: 'Cristian', lastName: 'Romero', depth: 0.34, lateral: 0.37 },
      { firstName: 'Nicolás', lastName: 'Otamendi', depth: 0.34, lateral: 0.63 },
      { firstName: 'Nahuel', lastName: 'Molina', depth: 0.38, lateral: 0.88 },
      { firstName: 'Alexis', lastName: 'Mac Allister', depth: 0.62, lateral: 0.25 },
      { firstName: 'Enzo', lastName: 'Fernández', depth: 0.58, lateral: 0.5 },
      { firstName: 'Rodrigo', lastName: 'De Paul', depth: 0.62, lateral: 0.75 },
      { firstName: 'Ángel', lastName: 'Di María', depth: 0.88, lateral: 0.15 },
      { firstName: 'Julián', lastName: 'Álvarez', depth: 0.92, lateral: 0.5 },
      { firstName: 'Lionel', lastName: 'Messi', depth: 0.88, lateral: 0.85 },
    ],
  },
  {
    id: 'esp',
    side: 'right',
    fillColor: '#c8102e',
    strokeColor: '#ffc400',
    goalkeeperFill: '#a3e635',
    slots: [
      { firstName: 'Unai', lastName: 'Simón', isGoalkeeper: true, depth: 0.05, lateral: 0.5 },
      { firstName: 'Marc', lastName: 'Cucurella', depth: 0.38, lateral: 0.12 },
      { firstName: 'Aymeric', lastName: 'Laporte', depth: 0.34, lateral: 0.37 },
      { firstName: 'Robin', lastName: 'Le Normand', depth: 0.34, lateral: 0.63 },
      { firstName: 'Dani', lastName: 'Carvajal', depth: 0.38, lateral: 0.88 },
      { firstName: 'Rodri', lastName: 'Hernández', depth: 0.56, lateral: 0.36 },
      { firstName: 'Martín', lastName: 'Zubimendi', depth: 0.56, lateral: 0.64 },
      { firstName: 'Nico', lastName: 'Williams', depth: 0.76, lateral: 0.18 },
      { firstName: 'Pedri', lastName: 'González', depth: 0.74, lateral: 0.5 },
      { firstName: 'Lamine', lastName: 'Yamal', depth: 0.76, lateral: 0.82 },
      { firstName: 'Álvaro', lastName: 'Morata', depth: 0.93, lateral: 0.5 },
    ],
  },
]

function toRenderPlayers(team: DemoTeam): RenderPlayer[] {
  return team.slots.map((slot, index) => {
    const halfLength = FIELD_LENGTH / 2
    const x =
      team.side === 'left' ? slot.depth * halfLength : FIELD_LENGTH - slot.depth * halfLength
    // The right-hand team faces the other way, so its lateral axis is mirrored.
    const lateral = team.side === 'left' ? slot.lateral : 1 - slot.lateral
    return {
      id: `${team.id}-${index}`,
      name: formatPlayerLabel(slot.firstName, slot.lastName),
      teamId: team.id,
      x,
      y: lateral * FIELD_WIDTH,
      isGoalkeeper: !!slot.isGoalkeeper,
      fillColor: slot.isGoalkeeper ? team.goalkeeperFill : team.fillColor,
      strokeColor: team.strokeColor,
    }
  })
}

export function createDemoSnapshot(): RenderSnapshot {
  return {
    players: DEMO_TEAMS.flatMap(toRenderPlayers),
    ball: { x: PITCH.centreSpot.x, y: PITCH.centreSpot.y },
  }
}
