import type { BoardCategoryView, BoardTileView } from '../types'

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

export function formatTriesBadge(tile: BoardTileView): string | null {
  if (tile.tries <= 0) {
    return null
  }
  if (tile.maxTries !== null) {
    return `${tile.tries}/${tile.maxTries}`
  }
  return tile.tries === 1 ? '1 try' : `${tile.tries} tries`
}
