import { describe, expect, it } from 'vitest'
import { confettiConfig, confettiLevelForStage, type ConfettiLevel } from './confettiLevels'

const ORDER: ConfettiLevel[] = ['match', 'quarter-final', 'semi-final', 'final', 'champion']

describe('confetti levels', () => {
  it('maps each tournament stage to a level', () => {
    expect(confettiLevelForStage('GROUP')).toBe('match')
    expect(confettiLevelForStage('QUARTER_FINAL')).toBe('quarter-final')
    expect(confettiLevelForStage('SEMI_FINAL')).toBe('semi-final')
    expect(confettiLevelForStage('FINAL')).toBe('final')
  })

  it('gets grander at every level: more pieces overall, colours and bursts never fewer', () => {
    const total = (l: ConfettiLevel) => confettiConfig(l).piecesPerBurst * confettiConfig(l).bursts
    for (let i = 1; i < ORDER.length; i++) {
      const [prev, next] = [confettiConfig(ORDER[i - 1]), confettiConfig(ORDER[i])]
      expect(total(ORDER[i])).toBeGreaterThan(total(ORDER[i - 1]))
      expect(next.colourCount).toBeGreaterThanOrEqual(prev.colourCount)
      expect(next.bursts).toBeGreaterThanOrEqual(prev.bursts)
    }
    expect(confettiConfig('champion').bursts).toBeGreaterThan(confettiConfig('final').bursts)
  })
})
