import type { TeamDefinition } from '../models/types'

export const BALL_COLOR = '#ffffff'
export const GRASS_COLOR = '#2c8943'

/** Minimum perceptual distance between any two things the viewer must tell apart. */
export const MIN_KIT_DISTANCE = 130

/** Fallback colours, tried in order when a team's own colours clash. */
const FALLBACK_PALETTE = [
  '#dc2626',
  '#2563eb',
  '#facc15',
  '#f97316',
  '#111827',
  '#7c3aed',
  '#0ea5e9',
  '#ec4899',
  '#a16207',
  '#f8fafc',
]

function toRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16)) as [number, number, number]
}

/** "Redmean" colour distance: a cheap approximation of how different two colours look. */
export function colorDistance(a: string, b: string): number {
  const [r1, g1, b1] = toRgb(a)
  const [r2, g2, b2] = toRgb(b)
  const redMean = (r1 + r2) / 2
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  return Math.sqrt(
    (2 + redMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - redMean) / 256) * db * db,
  )
}

function clearance(color: string, others: readonly string[]): number {
  return Math.min(...others.map((other) => colorDistance(color, other)))
}

/** The first candidate that is clearly distinct from everything, else the most distinct one. */
function pickColor(candidates: readonly string[], avoid: readonly string[]): string {
  const unique = [...new Set(candidates)]
  const firstClear = unique.find((c) => clearance(c, avoid) >= MIN_KIT_DISTANCE)
  if (firstClear) return firstClear
  return unique.reduce((best, c) => (clearance(c, avoid) > clearance(best, avoid) ? c : best))
}

/** Shirt trim: whichever of the team's own colours stands out most against the shirt. */
function pickTrim(team: TeamDefinition, fill: string): string {
  const options = [team.secondaryColor, team.primaryColor, '#ffffff', '#111827']
  return options.reduce((best, c) =>
    colorDistance(c, fill) > colorDistance(best, fill) ? c : best,
  )
}

/**
 * Returns the two teams with colours adjusted so that both outfield kits, both goalkeepers, the
 * ball and the grass can all be told apart. Teams keep their own colours whenever those already
 * work, so only clashing teams change. The first team is treated as the reference.
 */
export function resolveMatchKits(
  teams: readonly [TeamDefinition, TeamDefinition],
): [TeamDefinition, TeamDefinition] {
  const [home, away] = teams
  const background = [BALL_COLOR, GRASS_COLOR]

  const homeFill = pickColor(
    [home.primaryColor, home.secondaryColor, ...FALLBACK_PALETTE],
    background,
  )
  const awayFill = pickColor(
    [away.primaryColor, away.secondaryColor, ...FALLBACK_PALETTE],
    [...background, homeFill],
  )
  const fills = [homeFill, awayFill]

  const homeKeeper = pickColor(
    [home.goalkeeperColor, ...FALLBACK_PALETTE],
    [...background, ...fills],
  )
  const awayKeeper = pickColor(
    [away.goalkeeperColor, ...FALLBACK_PALETTE],
    [...background, ...fills, homeKeeper],
  )

  return [
    {
      ...home,
      primaryColor: homeFill,
      secondaryColor: pickTrim(home, homeFill),
      goalkeeperColor: homeKeeper,
    },
    {
      ...away,
      primaryColor: awayFill,
      secondaryColor: pickTrim(away, awayFill),
      goalkeeperColor: awayKeeper,
    },
  ]
}
