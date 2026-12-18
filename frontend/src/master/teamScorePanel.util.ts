export { orderTeamsForPhase } from '../shared/gameDisplay.util'

export function parseScoreDelta(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    return null
  }
  const value = Number(trimmed)
  if (!Number.isInteger(value) || value === 0) {
    return null
  }
  return value
}
