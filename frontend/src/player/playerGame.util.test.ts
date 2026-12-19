import { describe, expect, it } from 'vitest'
import {
  formatTriesLabel,
  resolvePlayerViewTransition,
} from './playerGame.util'

describe('playerGame.util', () => {
  it('formats tries label with and without maxTries', () => {
    expect(formatTriesLabel(0, 3)).toBeNull()
    expect(formatTriesLabel(1, 3)).toBe('1 / 3 tries')
    expect(formatTriesLabel(1, null)).toBe('1 try')
    expect(formatTriesLabel(2, null)).toBe('2 tries')
  })

  it('auto-focuses newly opened live question', () => {
    const next = resolvePlayerViewTransition(
      { phase: 'BOARD', currentQuestionId: null },
      { phase: 'QUESTION_OPEN', currentQuestionId: 42 },
      { tab: 'scores', viewedQuestionId: null },
    )
    expect(next).toEqual({ tab: 'board', viewedQuestionId: 42 })
  })

  it('returns to board when host exits live question that player was viewing', () => {
    const next = resolvePlayerViewTransition(
      { phase: 'REVEAL', currentQuestionId: 42 },
      { phase: 'BOARD', currentQuestionId: null },
      { tab: 'board', viewedQuestionId: 42 },
    )
    expect(next).toEqual({ tab: 'board', viewedQuestionId: null })
  })

  it('keeps player on scores tab when host returns to board', () => {
    const next = resolvePlayerViewTransition(
      { phase: 'QUESTION_OPEN', currentQuestionId: 42 },
      { phase: 'BOARD', currentQuestionId: null },
      { tab: 'scores', viewedQuestionId: null },
    )
    expect(next).toEqual({ tab: 'scores', viewedQuestionId: null })
  })

  it('auto-switches to scores tab when game finishes', () => {
    const next = resolvePlayerViewTransition(
      { phase: 'BOARD', currentQuestionId: null },
      { phase: 'FINISHED', currentQuestionId: null },
      { tab: 'board', viewedQuestionId: 10 },
    )
    expect(next).toEqual({ tab: 'scores', viewedQuestionId: null })
  })
})
