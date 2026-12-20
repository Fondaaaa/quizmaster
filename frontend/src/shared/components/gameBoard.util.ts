import type { TFunction } from 'i18next'
import type {
  BoardCategoryView,
  BoardTileView,
  UnlockConditionView,
} from '../types'

export type BoardOrientation = 'columns' | 'rows'

export interface BoardTileMatch {
  categoryName: string
  tile: BoardTileView
}

export function findBoardTileWithCategory(
  categories: BoardCategoryView[],
  questionId: number | null,
): BoardTileMatch | null {
  if (questionId === null) {
    return null
  }
  for (const category of categories) {
    const match = category.tiles.find((tile) => tile.questionId === questionId)
    if (match) {
      return { categoryName: category.name, tile: match }
    }
  }
  return null
}

export function findBoardTile(
  categories: BoardCategoryView[],
  questionId: number | null,
): BoardTileView | null {
  return findBoardTileWithCategory(categories, questionId)?.tile ?? null
}

export function getDefaultOrientation(): BoardOrientation {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 639px)').matches
  ) {
    return 'rows'
  }
  return 'columns'
}

export function formatTriesBadge(
  tile: BoardTileView,
  t: TFunction,
): string | null {
  if (tile.tries <= 0) {
    return null
  }
  if (tile.maxTries !== null) {
    return `${tile.tries}/${tile.maxTries}`
  }
  return t('board.tries', { count: tile.tries })
}

export function formatUnlockHint(
  condition: UnlockConditionView | null,
  t: TFunction,
): string | null {
  if (!condition) {
    return null
  }
  switch (condition.kind) {
    case 'TOTAL_SCORE':
      return t('board.unlockHint.totalScore', {
        threshold: condition.threshold,
      })
    case 'TEAM_SCORE':
      return t('board.unlockHint.teamScore', {
        threshold: condition.threshold,
      })
    case 'POSITIONS_CLEARED':
      return condition.threshold === 1
        ? t('board.unlockHint.positionsClearedOne')
        : t('board.unlockHint.positionsClearedRange', {
            threshold: condition.threshold,
          })
  }
}
