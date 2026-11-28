import { describe, expect, it } from 'vitest'
import { controlChance, tackleChance } from './probabilities'

describe('probabilities', () => {
  it('stay within bounds', () => {
    for (const rating of [1, 50, 100]) {
      for (const pressure of [0, 3, 10]) {
        for (const speed of [0, 1]) {
          const c = controlChance(rating, speed, pressure)
          expect(c).toBeGreaterThanOrEqual(0.1)
          expect(c).toBeLessThanOrEqual(0.95)
        }
        const t = tackleChance(rating, 100 - rating, pressure)
        expect(t).toBeGreaterThanOrEqual(0.08)
        expect(t).toBeLessThanOrEqual(0.7)
      }
    }
  })

  it('improve with rating without guaranteeing success', () => {
    expect(controlChance(90, 0, 0)).toBeGreaterThan(controlChance(60, 0, 0))
    expect(tackleChance(90, 70, 0)).toBeGreaterThan(tackleChance(60, 70, 0))
    expect(controlChance(100, 0, 0)).toBeLessThan(1)
  })

  it('get harder with ball speed and pressure', () => {
    expect(controlChance(80, 1, 0)).toBeLessThan(controlChance(80, 0, 0))
    expect(controlChance(80, 0, 3)).toBeLessThan(controlChance(80, 0, 0))
  })
})
