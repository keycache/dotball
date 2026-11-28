import { FIELD_LENGTH, FIELD_WIDTH, type Point } from './types'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface PitchGeometry {
  length: number
  width: number
  boundary: Rect
  halfwayX: number
  centreSpot: Point
  centreCircleRadius: number
  penaltyAreas: { left: Rect; right: Rect }
  goalAreas: { left: Rect; right: Rect }
  penaltySpots: { left: Point; right: Point }
  penaltyArcRadius: number
  /** Half-angle (radians) of the visible penalty arc, measured from the pitch's x axis. */
  penaltyArcHalfAngle: number
  cornerArcRadius: number
  /** Goal frames sit behind the goal line, outside the boundary rectangle. */
  goals: { left: Rect; right: Rect }
  goalMouth: { yMin: number; yMax: number }
}

// 1 logical unit = 10 cm of a 105 m x 68 m pitch, so FIFA line markings map directly.
const UNIT_PER_METRE = FIELD_LENGTH / 105

function m(metres: number): number {
  return metres * UNIT_PER_METRE
}

function buildPitchGeometry(): PitchGeometry {
  const centreY = FIELD_WIDTH / 2

  const penaltyAreaDepth = m(16.5)
  const penaltyAreaWidth = m(40.32)
  const goalAreaDepth = m(5.5)
  const goalAreaWidth = m(18.32)
  const penaltySpotDistance = m(11)
  const penaltyArcRadius = m(9.15)
  const goalMouthWidth = m(7.32)
  const goalDepth = m(2.4)

  const verticalRect = (depth: number, width: number, fromRight: boolean): Rect => ({
    x: fromRight ? FIELD_LENGTH - depth : 0,
    y: centreY - width / 2,
    width: depth,
    height: width,
  })

  const goalRect = (fromRight: boolean): Rect => ({
    x: fromRight ? FIELD_LENGTH : -goalDepth,
    y: centreY - goalMouthWidth / 2,
    width: goalDepth,
    height: goalMouthWidth,
  })

  return {
    length: FIELD_LENGTH,
    width: FIELD_WIDTH,
    boundary: { x: 0, y: 0, width: FIELD_LENGTH, height: FIELD_WIDTH },
    halfwayX: FIELD_LENGTH / 2,
    centreSpot: { x: FIELD_LENGTH / 2, y: centreY },
    centreCircleRadius: m(9.15),
    penaltyAreas: {
      left: verticalRect(penaltyAreaDepth, penaltyAreaWidth, false),
      right: verticalRect(penaltyAreaDepth, penaltyAreaWidth, true),
    },
    goalAreas: {
      left: verticalRect(goalAreaDepth, goalAreaWidth, false),
      right: verticalRect(goalAreaDepth, goalAreaWidth, true),
    },
    penaltySpots: {
      left: { x: penaltySpotDistance, y: centreY },
      right: { x: FIELD_LENGTH - penaltySpotDistance, y: centreY },
    },
    penaltyArcRadius,
    penaltyArcHalfAngle: Math.acos((penaltyAreaDepth - penaltySpotDistance) / penaltyArcRadius),
    cornerArcRadius: m(1),
    goals: { left: goalRect(false), right: goalRect(true) },
    goalMouth: { yMin: centreY - goalMouthWidth / 2, yMax: centreY + goalMouthWidth / 2 },
  }
}

/** Single source of truth for pitch geometry, shared by the renderer and the rules. */
export const PITCH: PitchGeometry = buildPitchGeometry()
