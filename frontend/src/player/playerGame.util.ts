import type { TFunction } from 'i18next'
import { i18n } from '../shared/i18n'
import type {
  BoardCategoryView,
  BoardTileView,
  GamePhase,
} from '../shared/types'
import type { ConnectionStatus } from '../shared/ws'

export type PlayerTab = 'board' | 'scores'

export interface TileLookup {
  categoryName: string
  tile: BoardTileView
}

export interface SnapshotCursor {
  phase: GamePhase
  currentQuestionId: number | null
}

export interface PlayerViewState {
  tab: PlayerTab
  viewedQuestionId: number | null
}

export const CONNECTION_DOT_CLASSES: Record<ConnectionStatus, string> = {
  connecting: 'bg-category',
  connected: 'bg-success',
  reconnecting: 'bg-danger animate-pulse',
  disconnected: 'bg-danger',
}

export function isLiveQuestionPhase(phase: GamePhase): boolean {
  return phase === 'QUESTION_OPEN' || phase === 'LOCKED' || phase === 'REVEAL'
}

export function initialTabForPhase(phase: GamePhase): PlayerTab {
  return phase === 'FINISHED' ? 'scores' : 'board'
}

export function findTileInfo(
  board: BoardCategoryView[],
  questionId: number | null,
): TileLookup | null {
  if (questionId === null) {
    return null
  }
  for (const category of board) {
    const tile = category.tiles.find((t) => t.questionId === questionId)
    if (tile) {
      return { categoryName: category.name, tile }
    }
  }
  return null
}

export function formatTriesLabel(
  tries: number,
  maxTries: number | null,
  t: TFunction = i18n.t,
): string | null {
  if (tries <= 0) {
    return null
  }
  if (maxTries !== null) {
    return t('player.questionDetail.triesOfMax', { tries, maxTries })
  }
  return t('board.tries', { count: tries })
}

export function resolvePlayerViewTransition(
  prev: SnapshotCursor,
  next: SnapshotCursor,
  current: PlayerViewState,
): PlayerViewState {
  if (
    isLiveQuestionPhase(next.phase) &&
    next.currentQuestionId !== null &&
    next.currentQuestionId !== prev.currentQuestionId
  ) {
    return { tab: 'board', viewedQuestionId: next.currentQuestionId }
  }

  if (next.phase === 'BOARD' && isLiveQuestionPhase(prev.phase)) {
    if (
      prev.currentQuestionId !== null &&
      current.viewedQuestionId === prev.currentQuestionId
    ) {
      return { tab: current.tab, viewedQuestionId: null }
    }
  }

  if (next.phase === 'FINISHED' && prev.phase !== 'FINISHED') {
    return { tab: 'scores', viewedQuestionId: null }
  }

  return current
}
