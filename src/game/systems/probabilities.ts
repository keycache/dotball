export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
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
