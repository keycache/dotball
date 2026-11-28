export function formatDate(timestamp: number | undefined): string {
  return timestamp === undefined ? 'Unknown date' : new Date(timestamp).toLocaleDateString()
}
