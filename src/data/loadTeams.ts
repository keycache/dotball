import argentinaData from './teams/argentina.json'
import spainData from './teams/spain.json'
import formation433Data from './formations/4-3-3.json'
import formation4231Data from './formations/4-2-3-1.json'
import type { FormationDefinition, FormationSlot } from '../game/models/formation'
import {
  PLAYER_POSITIONS,
  type PlayerDefinition,
  type PlayerPosition,
  type TeamDefinition,
} from '../game/models/types'

export interface FormationData {
  id: string
  name: string
  slots: { id: string; position: string; x: number; y: number }[]
}

export interface RosterData {
  id: string
  country: string
  shortName: string
  primaryColor: string
  secondaryColor: string
  goalkeeperColor: string
  formationId: string
  notes?: string
  players: {
    id: string
    firstName: string
    lastName: string
    position: string
    rating: number
    /** id of the formation slot this player starts in */
    slot: string
  }[]
}

const SQUAD_SIZE = 11

function isPlayerPosition(value: string): value is PlayerPosition {
  return (PLAYER_POSITIONS as readonly string[]).includes(value)
}

function isNormalized(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 1
}

export function buildFormation(data: FormationData): FormationDefinition {
  const fail = (message: string): never => {
    throw new Error(`Formation "${data.id}": ${message}`)
  }

  if (data.slots.length !== SQUAD_SIZE) fail(`must have ${SQUAD_SIZE} slots`)
  const slotIds = new Set(data.slots.map((slot) => slot.id))
  if (slotIds.size !== data.slots.length) fail('slot ids must be unique')

  const slots: FormationSlot[] = data.slots.map((slot) => {
    if (!isPlayerPosition(slot.position)) fail(`slot "${slot.id}" has unknown position`)
    if (!isNormalized(slot.x) || !isNormalized(slot.y)) {
      fail(`slot "${slot.id}" coordinates must be within 0..1`)
    }
    return { id: slot.id, position: slot.position as PlayerPosition, x: slot.x, y: slot.y }
  })

  if (slots.filter((slot) => slot.position === 'GK').length !== 1) {
    fail('must have exactly one goalkeeper slot')
  }
  return { id: data.id, name: data.name, slots }
}

export function buildTeam(
  data: RosterData,
  formations: Record<string, FormationDefinition>,
): TeamDefinition {
  const fail = (message: string): never => {
    throw new Error(`Team "${data.id}": ${message}`)
  }

  const formation = formations[data.formationId]
  if (!formation) fail(`unknown formation "${data.formationId}"`)
  if (data.players.length !== SQUAD_SIZE) fail(`must have exactly ${SQUAD_SIZE} players`)
  if (new Set(data.players.map((player) => player.id)).size !== data.players.length) {
    fail('player ids must be unique')
  }
  if (new Set(data.players.map((player) => player.slot)).size !== data.players.length) {
    fail('each player must start in a different formation slot')
  }

  const players: PlayerDefinition[] = data.players.map((player) => {
    const slot = formation.slots.find((candidate) => candidate.id === player.slot)
    if (!slot) return fail(`player "${player.id}" uses unknown slot "${player.slot}"`)
    if (player.position !== slot.position) {
      fail(`player "${player.id}" position ${player.position} does not match slot ${slot.id}`)
    }
    if (!Number.isInteger(player.rating) || player.rating < 1 || player.rating > 100) {
      fail(`player "${player.id}" rating must be an integer from 1 to 100`)
    }
    return {
      id: player.id,
      name: `${player.firstName} ${player.lastName}`,
      firstName: player.firstName,
      lastName: player.lastName,
      position: slot.position,
      rating: player.rating,
      formationSlot: { x: slot.x, y: slot.y },
    }
  })

  if (players.filter((player) => player.position === 'GK').length !== 1) {
    fail('must have exactly one goalkeeper')
  }

  return {
    id: data.id,
    country: data.country,
    shortName: data.shortName,
    primaryColor: data.primaryColor,
    secondaryColor: data.secondaryColor,
    goalkeeperColor: data.goalkeeperColor,
    formationId: data.formationId,
    players,
  }
}

export const FORMATIONS: Record<string, FormationDefinition> = Object.fromEntries(
  [formation433Data, formation4231Data].map((data) => [data.id, buildFormation(data)]),
)

/** Argentina first, Spain second: Argentina takes the first-half kickoff. */
export const TEAMS: [TeamDefinition, TeamDefinition] = [
  buildTeam(argentinaData, FORMATIONS),
  buildTeam(spainData, FORMATIONS),
]
