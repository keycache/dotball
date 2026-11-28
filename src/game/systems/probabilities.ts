import { SIM } from '../config/constants'

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Multiplier on pass and shot speed: 1 at power 70, faster for harder strikers. */
export function powerSpeedFactor(power: number): number {
  return 1 + SIM.powerSpeedSpread * ((power - 70) / 30)
}

/** Chance that a player brings a nearby loose ball under control. */
export function controlChance(rating: number, ballSpeedRatio: number, pressure: number): number {
  return clamp(0.55 + (rating - 70) * 0.01 - ballSpeedRatio * 0.4 - pressure * 0.08, 0.1, 0.95)
}

/** Chance that a tackler wins the ball from a carrier. */
export function tackleChance(
  tacklerRating: number,
  carrierRating: number,
  pressure: number,
): number {
  return clamp(0.3 + (tacklerRating - carrierRating) * 0.008 + pressure * 0.04, 0.08, 0.7)
}

/** Chance that a pass is delivered accurately to the intended spot. */
export function passAccuracy(rating: number, distance: number, pressure: number): number {
  return clamp(0.9 + (rating - 70) * 0.004 - (distance / 1000) * 0.5 - pressure * 0.08, 0.35, 0.97)
}

/** Standard deviation (units) of shot aim error: worse for lower rating, long range and pressure. */
export function aimSigma(rating: number, distance: number, pressure: number): number {
  return clamp((100 - rating) * 0.4 + distance * 0.045 + pressure * 8, 4, 80)
}

/** Chance that a keeper stops an on-target shot, given how far they are from the shot path. */
export function saveChance(rating: number, pathDistance: number, reach: number): number {
  const proximity = clamp(1 - pathDistance / reach, 0, 1)
  return clamp(0.15 + (rating - 70) * 0.01 + 0.5 * proximity, 0.05, 0.85)
}

/** Chance that a nearby player cuts out a ball in flight. */
export function interceptChance(rating: number, ballSpeedRatio: number): number {
  return clamp(0.4 + (rating - 70) * 0.008 - ballSpeedRatio * 0.2, 0.1, 0.8)
}
