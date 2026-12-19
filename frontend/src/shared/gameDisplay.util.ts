import type { GamePhase, TeamState } from './types'
import type { ConnectionStatus } from './ws'

export const PHASE_LABELS: Record<GamePhase, string> = {
  LOBBY: 'Lobby',
  BOARD: 'Board',
  QUESTION_OPEN: 'Question Open',
  LOCKED: 'Locked',
  REVEAL: 'Show Answer',
  FINISHED: 'Finished',
}

export const CONNECTION_LABELS: Record<ConnectionStatus, string> = {
  connecting: 'Connecting',
  connected: 'Live',
  reconnecting: 'Reconnecting',
  disconnected: 'Disconnected',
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
