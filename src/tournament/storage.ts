import type { MatchEvent, MatchEventType } from '../game/engine/matchEvents'
import type { Fixture, MatchResult, Tournament } from './tournament'

export const STORAGE_KEY = 'dotball:tournaments'
export const STORAGE_VERSION = 1
export const HISTORY_LIMIT = 5

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** [type, time, team index in the fixture, player, other player, onTarget (1/0), x, y] */
type CompactEvent = [
  string,
  number,
  0 | 1,
  string,
  string | null,
  0 | 1 | null,
  number | null,
  number | null,
]

export function encodeEvents(
  events: readonly MatchEvent[],
  teamIds: readonly string[],
): CompactEvent[] {
  return events.map((e) => [
    e.type,
    e.timeSeconds,
    e.teamId === teamIds[0] ? 0 : 1,
    e.playerId,
    e.otherPlayerId ?? null,
    e.onTarget === undefined ? null : e.onTarget ? 1 : 0,
    e.x ?? null,
    e.y ?? null,
  ])
}

export function decodeEvents(
  rows: readonly CompactEvent[],
  teamIds: readonly string[],
): MatchEvent[] {
  return rows.map(([type, timeSeconds, team, playerId, other, onTarget, x, y]) => {
    const event: MatchEvent = {
      type: type as MatchEventType,
      timeSeconds,
      teamId: teamIds[team],
      playerId,
    }
    if (other !== null) event.otherPlayerId = other
    if (onTarget !== null) event.onTarget = onTarget === 1
    if (x !== null) event.x = x
    if (y !== null) event.y = y
    return event
  })
}

type StoredFixture = Omit<Fixture, 'result'> & {
  result?: Omit<MatchResult, 'events'> & { events: CompactEvent[] }
}
type StoredTournament = Omit<Tournament, 'fixtures'> & { fixtures: StoredFixture[] }

function pack(tournament: Tournament): StoredTournament {
  return {
    ...tournament,
    fixtures: tournament.fixtures.map((f) =>
      f.result
        ? { ...f, result: { ...f.result, events: encodeEvents(f.result.events, f.teamIds) } }
        : (f as StoredFixture),
    ),
  }
}

function unpack(stored: StoredTournament): Tournament {
  return {
    ...stored,
    fixtures: stored.fixtures.map((f) =>
      f.result
        ? { ...f, result: { ...f.result, events: decodeEvents(f.result.events, f.teamIds) } }
        : (f as Fixture),
    ),
  }
}

export function serialise(active: Tournament | undefined, history: readonly Tournament[]): string {
  return JSON.stringify({
    version: STORAGE_VERSION,
    active: active ? pack(active) : null,
    history: history.map(pack),
  })
}

/** Browsers typically allow about 5 million characters per origin in localStorage. */
export const STORAGE_LIMIT_CHARS = 5_000_000
export const STORAGE_WARNING_FRACTION = 0.8

export interface StorageUsage {
  chars: number
  fraction: number
  nearLimit: boolean
}

/** Approximate share of the localStorage quota used by the saved tournaments. */
export function storageUsage(
  active: Tournament | undefined,
  history: readonly Tournament[],
): StorageUsage {
  const chars = serialise(active, history).length
  const fraction = chars / STORAGE_LIMIT_CHARS
  return { chars, fraction, nearLimit: fraction >= STORAGE_WARNING_FRACTION }
}

interface Parsed {
  active?: Tournament
  history: Tournament[]
}

/** Throws on malformed data or an unknown version. */
export function deserialise(text: string): Parsed {
  const data = JSON.parse(text)
  if (!data || typeof data !== 'object') throw new Error('not an object')
  if (data.version !== STORAGE_VERSION) throw new Error(`unsupported version ${data.version}`)
  if (!Array.isArray(data.history)) throw new Error('history missing')
  const check = (t: StoredTournament) => {
    if (!t || typeof t.id !== 'string' || !Array.isArray(t.fixtures) || !Array.isArray(t.groups)) {
      throw new Error('malformed tournament')
    }
    return unpack(t)
  }
  return {
    active: data.active ? check(data.active) : undefined,
    history: data.history.map(check),
  }
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/**
 * Keeps the active tournament and the completed ones in memory and mirrors them to storage. If
 * storage is missing, full or holds unreadable data, play continues in memory and `error` says why.
 */
export class TournamentStore {
  active?: Tournament
  /** Completed tournaments, newest first, at most HISTORY_LIMIT. */
  history: Tournament[] = []
  error?: string

  private readonly storage: StorageLike | null

  constructor(storage: StorageLike | null = defaultStorage()) {
    this.storage = storage
    this.load()
  }

  private load(): void {
    if (!this.storage) {
      this.error = 'Browser storage is unavailable; progress will be lost on refresh.'
      return
    }
    try {
      const text = this.storage.getItem(STORAGE_KEY)
      if (text === null) return
      const parsed = deserialise(text)
      this.active = parsed.active
      this.history = parsed.history.slice(0, HISTORY_LIMIT)
    } catch {
      this.error = 'Saved tournament data could not be read and was ignored.'
    }
  }

  private persist(): void {
    if (!this.storage) return
    try {
      this.storage.setItem(STORAGE_KEY, serialise(this.active, this.history))
      this.error = undefined
    } catch {
      this.error = 'Could not save progress (storage full or disabled); continuing in memory.'
    }
  }

  /** The tournament that would be dropped if the active one finished now. */
  get oldestAtRisk(): Tournament | undefined {
    return this.history.length >= HISTORY_LIMIT ? this.history[this.history.length - 1] : undefined
  }

  /** Saves progress; a tournament with a champion moves to history and ends the active one. */
  saveActive(tournament: Tournament): void {
    if (tournament.championId) {
      const finished = { ...tournament, completedAt: tournament.completedAt ?? Date.now() }
      this.history = [finished, ...this.history.filter((t) => t.id !== tournament.id)].slice(
        0,
        HISTORY_LIMIT,
      )
      this.active = undefined
    } else {
      this.active = tournament
    }
    this.persist()
  }

  /** Discards the active tournament; history is untouched. */
  restartActive(): void {
    this.active = undefined
    this.persist()
  }

  /** Removes completed tournaments; the active one is untouched. */
  clearHistory(): void {
    this.history = []
    this.persist()
  }
}
