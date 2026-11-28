import type { PlayerAttributes, TeamDefinition } from '../game/models/types'
import { ATTRIBUTE_KEYS, POSITION_GROUP } from '../game/models/types'
import { FORMATIONS } from './loadTeams'

/**
 * Returns the team with a freshly drawn XI for the given formation. Each slot is filled from the
 * squad by position group, preferring an exact position match; nobody is used twice.
 */
export function buildLineup(
  team: TeamDefinition,
  formationId: string,
  random: () => number = Math.random,
): TeamDefinition {
  const formation = FORMATIONS[formationId]
  if (!formation) throw new Error(`Unknown formation "${formationId}"`)

  const pool = [...team.squad]
  const players = formation.slots.map((slot) => {
    const sameGroup = pool.filter((p) => p.group === POSITION_GROUP[slot.position])
    const exact = sameGroup.filter((p) => p.position === slot.position)
    const candidates = exact.length > 0 ? exact : sameGroup
    if (candidates.length === 0) throw new Error(`Squad cannot fill slot ${slot.id}`)
    const chosen = candidates[Math.floor(random() * candidates.length)]
    pool.splice(pool.indexOf(chosen), 1)
    return { ...chosen, formationSlot: { x: slot.x, y: slot.y } }
  })

  return { ...team, formationId, players }
}

/** Mean of each attribute across a team's starting XI. */
export function averageAttributes(team: TeamDefinition): PlayerAttributes {
  const result = {} as PlayerAttributes
  for (const key of ATTRIBUTE_KEYS) {
    result[key] = Math.round(
      team.players.reduce((sum, p) => sum + p.attributes[key], 0) / team.players.length,
    )
  }
  return result
}
