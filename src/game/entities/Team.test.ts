import { describe, expect, it } from 'vitest'
import { TEAMS } from '../../data/loadTeams'
import { PITCH } from '../models/pitch'
import { FIELD_LENGTH, FIELD_WIDTH } from '../models/types'
import { createKickoffSetup, toPitchPosition } from './Team'

describe('toPitchPosition', () => {
  it('mirrors a formation point by 180 degrees for the right-hand defending side', () => {
    const left = toPitchPosition({ x: 0.2, y: 0.1 }, 'LEFT')
    const right = toPitchPosition({ x: 0.2, y: 0.1 }, 'RIGHT')
    expect(right.x).toBeCloseTo(FIELD_LENGTH - left.x)
    expect(right.y).toBeCloseTo(FIELD_WIDTH - left.y)
  })
})

describe('createKickoffSetup', () => {
  it('first half: Argentina kicks off, defends the left and owns the ball at the centre', () => {
    const setup = createKickoffSetup(TEAMS, 1)
    expect(setup.possessionTeamId).toBe(TEAMS[0].id)
    expect(setup.players).toHaveLength(22)
    expect(setup.ball.x).toBe(PITCH.centreSpot.x)
    const taker = setup.players.find((p) => p.playerId === setup.ball.ownerPlayerId)!
    expect(taker.teamId).toBe(TEAMS[0].id)
    const gk = setup.players.find((p) => p.playerId === TEAMS[0].players[0].id)!
    expect(gk.x).toBeLessThan(PITCH.centreSpot.x)
  })

  it('second half: sides swap and Spain kicks off', () => {
    const setup = createKickoffSetup(TEAMS, 2)
    expect(setup.possessionTeamId).toBe(TEAMS[1].id)
    const argGk = setup.players.find((p) => p.playerId === TEAMS[0].players[0].id)!
    expect(argGk.x).toBeGreaterThan(PITCH.centreSpot.x)
  })

  it('keeps everyone in their own half and opponents out of the centre circle', () => {
    const setup = createKickoffSetup(TEAMS, 1)
    for (const p of setup.players) {
      const ownsLeft = p.teamId === TEAMS[0].id
      if (ownsLeft) expect(p.x).toBeLessThanOrEqual(PITCH.centreSpot.x)
      else {
        expect(p.x).toBeGreaterThanOrEqual(PITCH.centreSpot.x)
        const d = Math.hypot(p.x - PITCH.centreSpot.x, p.y - PITCH.centreSpot.y)
        expect(d).toBeGreaterThanOrEqual(PITCH.centreCircleRadius)
      }
    }
  })
})
