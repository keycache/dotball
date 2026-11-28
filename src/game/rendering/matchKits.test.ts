import { describe, expect, it } from 'vitest'
import { ALL_TEAMS as TEAMS } from '../../data/loadTeams'
import {
  BALL_COLOR,
  GRASS_COLOR,
  MIN_KIT_DISTANCE,
  colorDistance,
  resolveMatchKits,
} from './matchKits'

describe('resolveMatchKits', () => {
  it('keeps colours that already contrast', () => {
    const spain = TEAMS.find((t) => t.id === 'esp')!
    const japan = TEAMS.find((t) => t.id === 'jpn')!
    const [a, b] = resolveMatchKits([spain, japan])
    expect(a.primaryColor).toBe(spain.primaryColor)
    expect(b.primaryColor).toBe(japan.primaryColor)
  })

  it('gives every possible pairing distinguishable shirts, keepers, ball and grass', () => {
    for (const home of TEAMS) {
      for (const away of TEAMS) {
        if (home.id === away.id) continue
        const [a, b] = resolveMatchKits([home, away])
        const label = `${home.id} v ${away.id}`
        const kits = [a.primaryColor, b.primaryColor]
        expect(colorDistance(kits[0], kits[1]), label).toBeGreaterThanOrEqual(MIN_KIT_DISTANCE)
        for (const color of [...kits, a.goalkeeperColor, b.goalkeeperColor]) {
          expect(colorDistance(color, BALL_COLOR), label).toBeGreaterThanOrEqual(MIN_KIT_DISTANCE)
          expect(colorDistance(color, GRASS_COLOR), label).toBeGreaterThanOrEqual(MIN_KIT_DISTANCE)
        }
        for (const keeper of [a.goalkeeperColor, b.goalkeeperColor]) {
          for (const kit of kits) {
            expect(colorDistance(keeper, kit), label).toBeGreaterThanOrEqual(MIN_KIT_DISTANCE)
          }
        }
        expect(colorDistance(a.goalkeeperColor, b.goalkeeperColor), label).toBeGreaterThanOrEqual(
          MIN_KIT_DISTANCE,
        )
      }
    }
  })
})
