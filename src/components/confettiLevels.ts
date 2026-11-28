import type { Stage } from '../tournament/tournament'

export type ConfettiLevel = 'match' | 'quarter-final' | 'semi-final' | 'final' | 'champion'

export interface ConfettiConfig {
  /** Pieces in each burst. */
  piecesPerBurst: number
  /** How many distinct colours are used. */
  colourCount: number
  /** Number of bursts; each one starts `burstGapSeconds` after the previous. */
  bursts: number
  burstGapSeconds: number
}

export const CONFETTI_COLOURS = [
  '#fbbf24',
  '#34d399',
  '#60a5fa',
  '#f472b6',
  '#f87171',
  '#a78bfa',
  '#fb923c',
  '#2dd4bf',
  '#facc15',
  '#e879f9',
  '#ffffff',
  '#4ade80',
]

const CONFIGS: Record<ConfettiLevel, ConfettiConfig> = {
  match: { piecesPerBurst: 90, colourCount: 6, bursts: 1, burstGapSeconds: 0 },
  'quarter-final': { piecesPerBurst: 130, colourCount: 7, bursts: 1, burstGapSeconds: 0 },
  'semi-final': { piecesPerBurst: 150, colourCount: 8, bursts: 2, burstGapSeconds: 2.5 },
  final: { piecesPerBurst: 180, colourCount: 10, bursts: 3, burstGapSeconds: 2.5 },
  champion: { piecesPerBurst: 220, colourCount: 12, bursts: 6, burstGapSeconds: 2.5 },
}

export function confettiConfig(level: ConfettiLevel): ConfettiConfig {
  return CONFIGS[level]
}

export function confettiLevelForStage(stage: Stage): ConfettiLevel {
  switch (stage) {
    case 'QUARTER_FINAL':
      return 'quarter-final'
    case 'SEMI_FINAL':
      return 'semi-final'
    case 'FINAL':
      return 'final'
    default:
      return 'match'
  }
}
