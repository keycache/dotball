import { describe, expect, it } from 'vitest'
import { ALL_TEAMS } from '../../data/loadTeams'
import { maxSpeedFor } from '../systems/MovementSystem'
import { powerSpeedFactor } from '../systems/probabilities'
import { placementQuality } from '../models/types'

describe('pace, shot power and accuracy', () => {
  const outfielder = ALL_TEAMS[0].players.find((p) => p.position === 'ST')!

  it('gives faster players a higher top speed, independent of overall rating', () => {
    const slow = { ...outfielder, attributes: { ...outfielder.attributes, pace: 40 } }
    const fast = { ...outfielder, attributes: { ...outfielder.attributes, pace: 95 } }
    expect(maxSpeedFor(fast)).toBeGreaterThan(maxSpeedFor(slow))
    expect(maxSpeedFor({ ...slow, rating: 99 })).toBe(maxSpeedFor({ ...slow, rating: 10 }))
  })

  it('makes harder strikers send passes and shots faster, neutral at 70', () => {
    expect(powerSpeedFactor(70)).toBe(1)
    expect(powerSpeedFactor(95)).toBeGreaterThan(powerSpeedFactor(60))
  })

  it('rewards accuracy in ball placement', () => {
    const base = outfielder.attributes
    expect(placementQuality({ ...base, accuracy: 95 })).toBeGreaterThan(
      placementQuality({ ...base, accuracy: 50 }),
    )
  })
})
