import type { BoardCategoryView } from '../shared/types'

export function countPlayedInCategory(category: BoardCategoryView): number {
  return category.tiles.filter((tile) => tile.played).length
}

export function categoryHasActiveQuestion(
  category: BoardCategoryView,
  activeQuestionId: number | null,
): boolean {
  if (activeQuestionId === null) {
    return false
  }
  return category.tiles.some((tile) => tile.questionId === activeQuestionId)
}
