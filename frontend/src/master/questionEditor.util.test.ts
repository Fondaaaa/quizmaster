import { describe, expect, it } from 'vitest'
import type { McOption } from '../shared/types'
import { suggestNextOptionId } from './questionEditor.util'

describe('suggestNextOptionId', () => {
  it('returns the first unused lowercase letter', () => {
    expect(suggestNextOptionId([])).toBe('a')
    expect(
      suggestNextOptionId([
        { id: 'A', text: 'First', correct: true },
        { id: ' c ', text: 'Third', correct: false },
      ]),
    ).toBe('b')
  })

  it('falls back to optN when all 26 letters are used', () => {
    const allLetters: McOption[] = Array.from({ length: 26 }, (_, i) => ({
      id: String.fromCharCode(97 + i),
      text: `Option ${i}`,
      correct: false,
    }))
    expect(suggestNextOptionId(allLetters)).toBe('opt27')
  })
})
