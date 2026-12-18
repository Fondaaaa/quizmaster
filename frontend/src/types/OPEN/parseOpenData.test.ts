import { describe, expect, it } from 'vitest'
import { parseOpenData } from './parseOpenData'

describe('parseOpenData', () => {
  it('returns null when data is null or missing (pre-reveal player view)', () => {
    expect(parseOpenData(null)).toBeNull()
    expect(parseOpenData(undefined)).toBeNull()
  })

  it('parses accepted answers array on reveal or master view', () => {
    expect(parseOpenData({ answers: ['Paris', 'paris'] })).toEqual([
      'Paris',
      'paris',
    ])
    expect(parseOpenData({ answers: [] })).toEqual([])
  })

  it('filters out non-string items and returns null for invalid structure', () => {
    expect(parseOpenData({ answers: 'Paris' })).toBeNull()
    expect(parseOpenData({ answers: ['Paris', 42, null] })).toEqual(['Paris'])
  })
})
