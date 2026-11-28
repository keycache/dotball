import argentinaData from './teams/argentina.json'
import brazilData from './teams/brazil.json'
import englandData from './teams/england.json'
import franceData from './teams/france.json'
import germanyData from './teams/germany.json'
import netherlandsData from './teams/netherlands.json'
import portugalData from './teams/portugal.json'
import spainData from './teams/spain.json'
import belgiumData from './teams/belgium.json'
import croatiaData from './teams/croatia.json'
import italyData from './teams/italy.json'
import japanData from './teams/japan.json'
import mexicoData from './teams/mexico.json'
import moroccoData from './teams/morocco.json'
import uruguayData from './teams/uruguay.json'
import usaData from './teams/usa.json'
import formation433Data from './formations/4-3-3.json'
import formation4231Data from './formations/4-2-3-1.json'
import type { FormationDefinition, FormationSlot } from '../game/models/formation'
import {
  ATTRIBUTE_KEYS,
  PLAYER_POSITIONS,
  POSITION_GROUP,
  overallRating,
  type PlayerAttributes,
  type PlayerDefinition,
  type PlayerPosition,
  type PositionGroup,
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
    attributes: PlayerAttributes
    /** id of the formation slot this player starts in; omitted for substitutes */
    slot?: string
  }[]
}

const SQUAD_SIZE = 11
export const MIN_SQUAD_PLAYERS = 18
export const MAX_SQUAD_PLAYERS = 23
const MIN_GOALKEEPERS = 2
/** Placeholder for players not in the default XI. */
const BENCH_SLOT = { x: 0.5, y: 0.5 }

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

function countByGroup(positions: PlayerPosition[]): Record<PositionGroup, number> {
  const counts: Record<PositionGroup, number> = { GK: 0, DEF: 0, MID: 0, FWD: 0 }
  for (const position of positions) counts[POSITION_GROUP[position]]++
  return counts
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
  if (data.players.length < MIN_SQUAD_PLAYERS || data.players.length > MAX_SQUAD_PLAYERS) {
    fail(`squad must have ${MIN_SQUAD_PLAYERS}..${MAX_SQUAD_PLAYERS} players`)
  }
  if (new Set(data.players.map((player) => player.id)).size !== data.players.length) {
    fail('player ids must be unique')
  }

  const starters = data.players.filter((player) => player.slot !== undefined)
  if (starters.length !== SQUAD_SIZE) fail(`must have exactly ${SQUAD_SIZE} starters`)
  if (new Set(starters.map((player) => player.slot)).size !== starters.length) {
    fail('each player must start in a different formation slot')
  }

  const squad: PlayerDefinition[] = data.players.map((player) => {
    if (!isPlayerPosition(player.position)) fail(`player "${player.id}" has unknown position`)
    const position = player.position as PlayerPosition
    for (const key of ATTRIBUTE_KEYS) {
      const value = player.attributes?.[key]
      if (!Number.isInteger(value) || value < 1 || value > 100) {
        fail(`player "${player.id}" attribute ${key} must be an integer from 1 to 100`)
      }
    }

    let formationSlot = BENCH_SLOT
    if (player.slot !== undefined) {
      const slot = formation.slots.find((candidate) => candidate.id === player.slot)
      if (!slot) return fail(`player "${player.id}" uses unknown slot "${player.slot}"`)
      if (position !== slot.position) {
        fail(`player "${player.id}" position ${position} does not match slot ${slot.id}`)
      }
      formationSlot = { x: slot.x, y: slot.y }
    }

    return {
      id: player.id,
      name: `${player.firstName} ${player.lastName}`,
      firstName: player.firstName,
      lastName: player.lastName,
      position,
      group: POSITION_GROUP[position],
      attributes: { ...player.attributes },
      rating: overallRating(position, player.attributes),
      formationSlot,
    }
  })

  const squadCounts = countByGroup(squad.map((player) => player.position))
  if (squadCounts.GK < MIN_GOALKEEPERS) fail(`squad needs at least ${MIN_GOALKEEPERS} goalkeepers`)
  for (const candidate of Object.values(formations)) {
    const needed = countByGroup(candidate.slots.map((slot) => slot.position))
    for (const group of Object.keys(needed) as PositionGroup[]) {
      if (squadCounts[group] < needed[group]) {
        fail(`squad has too few ${group} players to fill formation ${candidate.id}`)
      }
    }
  }

  const players = squad.filter((_, i) => data.players[i].slot !== undefined)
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
    squad,
  }
}

export const FORMATIONS: Record<string, FormationDefinition> = Object.fromEntries(
  [formation433Data, formation4231Data].map((data) => [data.id, buildFormation(data)]),
)

/** Every team available for selection; Argentina and Spain come first. */
export const ALL_TEAMS: TeamDefinition[] = [
  argentinaData,
  spainData,
  brazilData,
  englandData,
  franceData,
  germanyData,
  netherlandsData,
  portugalData,
  italyData,
  belgiumData,
  croatiaData,
  uruguayData,
  mexicoData,
  japanData,
  moroccoData,
  usaData,
].map((data) => buildTeam(data, FORMATIONS))

/** Argentina first, Spain second: Argentina takes the first-half kickoff. */
export const TEAMS: [TeamDefinition, TeamDefinition] = [ALL_TEAMS[0], ALL_TEAMS[1]]

export function findTeam(id: string): TeamDefinition {
  const team = ALL_TEAMS.find((candidate) => candidate.id === id)
  if (!team) throw new Error(`Unknown team "${id}"`)
  return team
}
