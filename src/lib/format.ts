export function formatSeconds(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  return minutes ? `${minutes}m ${String(seconds % 60).padStart(2, '0')}s` : `${seconds}s`
}

export const formatTokens = (tokens: number) => (tokens < 1000 ? String(tokens) : `${(tokens / 1000).toFixed(1)}k`)

export const formatCost = (dollars: number) => `$${dollars.toFixed(2)}`
