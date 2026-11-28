/** Label drawn next to a dot: `{last-name}. {first-letter-of-first-name}`, e.g. "Messi. L". */
export function formatPlayerLabel(firstName: string, lastName: string): string {
  const initial = firstName.trim().charAt(0).toUpperCase()
  return `${lastName.trim()}. ${initial}`
}
