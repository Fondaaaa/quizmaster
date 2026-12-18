import type { GamePhase, TeamState } from '../shared/types'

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

export function orderTeamsForPhase(
  teams: TeamState[],
  phase: GamePhase,
): TeamState[] {
  if (phase === 'LOBBY') {
    return teams
  }
  return [...teams].sort((a, b) => b.score - a.score || a.id - b.id)
}
