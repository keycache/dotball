import { PITCH } from './pitch'

describe('PITCH geometry', () => {
  it('centres penalty areas, goal areas and goal mouths on the short ends', () => {
    const centreY = PITCH.width / 2
    for (const side of ['left', 'right'] as const) {
      const penalty = PITCH.penaltyAreas[side]
      const goalArea = PITCH.goalAreas[side]
      expect(penalty.y + penalty.height / 2).toBeCloseTo(centreY)
      expect(goalArea.y + goalArea.height / 2).toBeCloseTo(centreY)
      expect(PITCH.goals[side].y + PITCH.goals[side].height / 2).toBeCloseTo(centreY)
    }
    expect((PITCH.goalMouth.yMin + PITCH.goalMouth.yMax) / 2).toBeCloseTo(centreY)
  })

  it('mirrors the left and right ends', () => {
    expect(PITCH.penaltyAreas.right.x + PITCH.penaltyAreas.left.width).toBeCloseTo(PITCH.length)
    expect(PITCH.penaltySpots.left.x + PITCH.penaltySpots.right.x).toBeCloseTo(PITCH.length)
    expect(PITCH.goals.left.x + PITCH.goals.left.width).toBe(0)
    expect(PITCH.goals.right.x).toBe(PITCH.length)
  })

  it('draws the penalty arc only outside the penalty area', () => {
    const spot = PITCH.penaltySpots.left
    const arcEndX = spot.x + PITCH.penaltyArcRadius * Math.cos(PITCH.penaltyArcHalfAngle)
    expect(arcEndX).toBeCloseTo(PITCH.penaltyAreas.left.width)
  })
})
