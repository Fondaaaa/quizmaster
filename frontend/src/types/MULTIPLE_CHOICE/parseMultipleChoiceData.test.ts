import { describe, expect, it } from 'vitest'
import { parseMultipleChoiceData } from './parseMultipleChoiceData'

describe('parseMultipleChoiceData', () => {
  it('parses pre-reveal player options without correct flags', () => {
    const result = parseMultipleChoiceData({
      options: [
        { id: 'a', text: 'Rome' },
        { id: 'b', text: 'Paris' },
      ],
    })

    expect(result).toEqual([
      { id: 'a', text: 'Rome' },
      { id: 'b', text: 'Paris' },
    ])
  })

  it('parses revealed and master options with correct flags', () => {
    const result = parseMultipleChoiceData({
      options: [
        { id: 'a', text: 'Rome', correct: false },
        { id: 'b', text: 'Paris', correct: true },
      ],
    })

    expect(result).toEqual([
      { id: 'a', text: 'Rome', correct: false },
      { id: 'b', text: 'Paris', correct: true },
    ])
  })

  it('returns an empty array for null or malformed payloads', () => {
    expect(parseMultipleChoiceData(null)).toEqual([])
    expect(parseMultipleChoiceData(undefined)).toEqual([])
    expect(parseMultipleChoiceData({ options: 'invalid' })).toEqual([])
    expect(
      parseMultipleChoiceData({
        options: [{ id: 123, text: 'bad' }, { id: 'a', text: 'good' }],
      }),
    ).toEqual([{ id: 'a', text: 'good' }])
  })
})
