import type { GamePhase, TeamState } from '../shared/types'

export { orderTeamsForPhase } from '../shared/gameDisplay.util'

export function orderMasterTeamsForPhase(
  teams: TeamState[],
  phase: GamePhase,
): TeamState[] {
  if (phase === 'FINISHED') {
    return [...teams].sort((a, b) => b.score - a.score || a.id - b.id)
  }
  return teams
}

export function getNextTeamId(
  teams: TeamState[],
  currentTeamId: number | null,
): number | null {
  if (teams.length === 0) {
    return null
  }
  const index = teams.findIndex((team) => team.id === currentTeamId)
  if (index === -1) {
    return teams[0].id
  }
  return teams[(index + 1) % teams.length].id
}

export function shuffleIds(
  ids: number[],
  random: () => number = Math.random,
): number[] {
  const copy = [...ids]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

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
