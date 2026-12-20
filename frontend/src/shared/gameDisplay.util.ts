import type { TFunction } from 'i18next'
import type { GamePhase, TeamState } from './types'
import type { ConnectionStatus } from './ws'

export function getPhaseLabel(phase: GamePhase, t: TFunction): string {
  return t(`phase.${phase}`)
}

export function getConnectionLabel(
  status: ConnectionStatus,
  t: TFunction,
): string {
  return t(`connection.${status}`)
}

export const CONNECTION_BADGE_CLASSES: Record<ConnectionStatus, string> = {
  connecting: 'bg-surface-subtle text-text-muted',
  connected: 'bg-success-bg text-success',
  reconnecting: 'bg-danger-bg text-danger',
  disconnected: 'bg-danger-bg text-danger',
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
