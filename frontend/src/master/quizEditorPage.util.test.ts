import { describe, expect, it } from 'vitest'
import type { CategoryDetail } from '../shared/types'
import {
  buildPreviewBoard,
  countQuizQuestions,
  swapAdjacentIds,
} from './quizEditorPage.util'

const SAMPLE_CATEGORIES: CategoryDetail[] = [
  {
    id: 1,
    name: 'History',
    description: 'World history',
    type: 'MULTIPLE_CHOICE',
    defaultPoints: 100,
    position: 0,
    questions: [
      {
        id: 10,
        position: 0,
        text: 'Q1',
        type: null,
        options: [],
        explanation: null,
        points: 100,
        media: [],
      },
      {
        id: 11,
        position: 1,
        text: 'Q2',
        type: 'OPEN',
        options: [],
        explanation: null,
        points: 200,
        media: [],
      },
    ],
  },
  {
    id: 2,
    name: 'Science',
    description: null,
    type: 'OPEN',
    defaultPoints: 100,
    position: 1,
    questions: [],
  },
]

describe('quizEditorPage.util', () => {
  it('counts total questions across all categories', () => {
    expect(countQuizQuestions([])).toBe(0)
    expect(countQuizQuestions(SAMPLE_CATEGORIES)).toBe(2)
  })

  it('builds a read-only preview board with unplayed tiles', () => {
    expect(buildPreviewBoard(SAMPLE_CATEGORIES)).toEqual([
      {
        id: 1,
        name: 'History',
        description: 'World history',
        tiles: [
          {
            questionId: 10,
            position: 0,
            points: 100,
            opened: false,
            played: false,
            revealed: false,
            tries: 0,
            maxTries: null,
            locked: false,
            unlockCondition: null,
          },
          {
            questionId: 11,
            position: 1,
            points: 200,
            opened: false,
            played: false,
            revealed: false,
            tries: 0,
            maxTries: null,
            locked: false,
            unlockCondition: null,
          },
        ],
      },
      {
        id: 2,
        name: 'Science',
        description: null,
        tiles: [],
      },
    ])
  })

  it('swaps adjacent IDs without mutating input and rejects out-of-bounds moves', () => {
    const ids = [10, 20, 30]
    expect(swapAdjacentIds(ids, 1, -1)).toEqual([20, 10, 30])
    expect(swapAdjacentIds(ids, 1, 1)).toEqual([10, 30, 20])
    expect(ids).toEqual([10, 20, 30])

    expect(swapAdjacentIds(ids, 0, -1)).toBeNull()
    expect(swapAdjacentIds(ids, 2, 1)).toBeNull()
  })
})
