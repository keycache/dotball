import { PITCH } from '../models/pitch'
import { createDemoSnapshot } from './demoScene'

describe('createDemoSnapshot', () => {
  const snapshot = createDemoSnapshot()

  it('has exactly 11 unique players per team, each with one goalkeeper', () => {
    expect(new Set(snapshot.players.map((p) => p.id)).size).toBe(22)
    for (const teamId of ['arg', 'esp']) {
      const team = snapshot.players.filter((p) => p.teamId === teamId)
      expect(team).toHaveLength(11)
      expect(team.filter((p) => p.isGoalkeeper)).toHaveLength(1)
    }
  })

  it('keeps players on the pitch and uses a goalkeeper colour distinct from outfield players', () => {
    for (const p of snapshot.players) {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(PITCH.length)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(PITCH.width)
    }
    for (const teamId of ['arg', 'esp']) {
      const team = snapshot.players.filter((p) => p.teamId === teamId)
      const keeper = team.find((p) => p.isGoalkeeper)!
      expect(
        team.filter((p) => !p.isGoalkeeper).every((p) => p.fillColor !== keeper.fillColor),
      ).toBe(true)
    }
  })
})
