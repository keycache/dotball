/** Picks two different team ids at random. */
export function pickRandomTeams(
  ids: string[],
  random: () => number = Math.random,
): [string, string] {
  const first = Math.floor(random() * ids.length)
  const rest = ids.filter((_, i) => i !== first)
  return [ids[first], rest[Math.floor(random() * rest.length)]]
}
