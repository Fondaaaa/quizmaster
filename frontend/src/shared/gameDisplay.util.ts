import type { GamePhase } from './types'
import type { ConnectionStatus } from './ws'

export const PHASE_LABELS: Record<GamePhase, string> = {
  LOBBY: 'Lobby',
  BOARD: 'Board',
  QUESTION_OPEN: 'Question Open',
  LOCKED: 'Locked',
  REVEAL: 'Reveal',
  FINISHED: 'Finished',
}

export const CONNECTION_LABELS: Record<ConnectionStatus, string> = {
  connecting: 'Connecting',
  connected: 'Live',
  reconnecting: 'Reconnecting',
  disconnected: 'Disconnected',
}
