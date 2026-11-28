import { describe, expect, it } from 'vitest'
import { ALL_TEAMS } from '../data/loadTeams'
import { createRandom } from '../game/engine/random'
import {
  HISTORY_LIMIT,
  STORAGE_KEY,
  TournamentStore,
  decodeEvents,
  encodeEvents,
  type StorageLike,
} from './storage'
import { createTournament, nextFixture, recordResult, type Tournament } from './tournament'

class MemoryStorage implements StorageLike {
  data = new Map<string, string>()
  getItem = (k: string) => this.data.get(k) ?? null
  setItem = (k: string, v: string) => void this.data.set(k, v)
  removeItem = (k: string) => void this.data.delete(k)
}

const events = [
  {
    type: 'SHOT' as const,
    timeSeconds: 3.5,
    teamId: 'a',
    playerId: 'p1',
    onTarget: true,
    x: 0.2,
    y: 0.4,
  },
  {
    type: 'PASS_COMPLETE' as const,
    timeSeconds: 4,
    teamId: 'b',
    playerId: 'p2',
    otherPlayerId: 'p3',
  },
]

const eventsFor = (teamIds: readonly string[]) =>
  events.map((e) => ({ ...e, teamId: e.teamId === 'a' ? teamIds[0] : teamIds[1] }))

function finished(seed: number): Tournament {
  let t = createTournament(ALL_TEAMS, createRandom(seed))
  for (let f = nextFixture(t); f; f = nextFixture(t)) {
    t = recordResult(t, f.id, {
      score: [1, 0],
      wentToExtraTime: false,
      winnerId: f.teamIds[0],
      events: eventsFor(f.teamIds),
    })
  }
  return t
}

describe('compact events', () => {
  it('round-trips and is smaller than the object form', () => {
    const teamIds = ['a', 'b']
    const rows = encodeEvents(events, teamIds)
    expect(decodeEvents(rows, teamIds)).toEqual(events)
    expect(JSON.stringify(rows).length).toBeLessThan(JSON.stringify(events).length)
  })
})

describe('TournamentStore', () => {
  it('saves progress and restores it in a new store', () => {
    const storage = new MemoryStorage()
    const store = new TournamentStore(storage)
    let t = createTournament(ALL_TEAMS, createRandom(1))
    t = recordResult(t, t.fixtures[0].id, {
      score: [2, 1],
      wentToExtraTime: false,
      winnerId: t.fixtures[0].teamIds[0],
      events: eventsFor(t.fixtures[0].teamIds),
    })
    store.saveActive(t)
    const restored = new TournamentStore(storage)
    expect(restored.active).toEqual(t)
    expect(restored.error).toBeUndefined()
  })

  it('moves a finished tournament to history and keeps only the latest five', () => {
    const storage = new MemoryStorage()
    const store = new TournamentStore(storage)
    const all = [1, 2, 3, 4, 5, 6].map(finished)
    all.slice(0, HISTORY_LIMIT).forEach((t) => store.saveActive(t))
    expect(store.oldestAtRisk?.id).toBe(all[0].id)
    store.saveActive(all[5])
    expect(store.active).toBeUndefined()
    const reloaded = new TournamentStore(storage)
    expect(reloaded.history.map((t) => t.id)).toEqual([5, 4, 3, 2, 1].map((i) => all[i].id))
    expect(reloaded.history[0]).toEqual({ ...all[5], completedAt: expect.any(Number) })
  })

  it('restart clears only the active tournament; clear history clears only completed ones', () => {
    const storage = new MemoryStorage()
    const store = new TournamentStore(storage)
    store.saveActive(finished(1))
    store.saveActive(createTournament(ALL_TEAMS, createRandom(2)))
    store.restartActive()
    expect(new TournamentStore(storage).active).toBeUndefined()
    expect(new TournamentStore(storage).history).toHaveLength(1)
    store.saveActive(createTournament(ALL_TEAMS, createRandom(3)))
    store.clearHistory()
    const reloaded = new TournamentStore(storage)
    expect(reloaded.history).toHaveLength(0)
    expect(reloaded.active).toBeDefined()
  })

  it('ignores corrupt data and unknown versions with a message', () => {
    for (const bad of ['{not json', '{"version":99,"history":[]}', '{"version":1}', 'null']) {
      const storage = new MemoryStorage()
      storage.setItem(STORAGE_KEY, bad)
      const store = new TournamentStore(storage)
      expect(store.active).toBeUndefined()
      expect(store.history).toEqual([])
      expect(store.error).toBeDefined()
    }
  })

  it('falls back to memory when storage is missing or throws', () => {
    const none = new TournamentStore(null)
    expect(none.error).toBeDefined()
    none.saveActive(createTournament(ALL_TEAMS, createRandom(1)))
    expect(none.active).toBeDefined()

    const full: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota')
      },
      removeItem: () => {},
    }
    const store = new TournamentStore(full)
    store.saveActive(createTournament(ALL_TEAMS, createRandom(1)))
    expect(store.active).toBeDefined()
    expect(store.error).toMatch(/Could not save/)
  })
})
