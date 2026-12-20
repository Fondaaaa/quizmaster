import type { BoardCategoryView, CategoryDetail } from '../shared/types'

export function countQuizQuestions(categories: CategoryDetail[]): number {
  return categories.reduce((sum, cat) => sum + cat.questions.length, 0)
}

export function buildPreviewBoard(
  categories: CategoryDetail[],
): BoardCategoryView[] {
  return categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    description: cat.description,
    tiles: cat.questions.map((q) => ({
      questionId: q.id,
      position: q.position,
      points: q.points,
      opened: false,
      played: false,
      revealed: false,
      tries: 0,
      maxTries: null,
      locked: false,
      unlockCondition: null,
    })),
  }))
}

export function swapAdjacentIds(
  ids: number[],
  index: number,
  delta: -1 | 1,
): number[] | null {
  const targetIndex = index + delta
  if (targetIndex < 0 || targetIndex >= ids.length) {
    return null
  }
  const currentId = ids[index]
  const swapId = ids[targetIndex]
  if (currentId === undefined || swapId === undefined) {
    return null
  }
  const next = [...ids]
  next[index] = swapId
  next[targetIndex] = currentId
  return next
}
