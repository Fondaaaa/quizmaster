import { describe, expect, it } from 'vitest'
import {
  PRESET_SCALES,
  detectPreset,
  parseCustomScale,
  sameScale,
} from './quizForm.util'

describe('quizForm.util', () => {
  it('compares scales by length and element order', () => {
    expect(sameScale([100, 200], [100, 200])).toBe(true)
    expect(sameScale([100, 200], [200, 100])).toBe(false)
    expect(sameScale([100], [100, 200])).toBe(false)
  })

  it('detects matching presets and falls back to custom', () => {
    expect(detectPreset([])).toBe('freeform')
    expect(detectPreset(PRESET_SCALES['1-5'])).toBe('1-5')
    expect(detectPreset(PRESET_SCALES['100-500'])).toBe('100-500')
    expect(detectPreset(PRESET_SCALES['100-1000'])).toBe('100-1000')
    expect(detectPreset([10, 20, 40])).toBe('custom')
  })

  it('parses valid comma-separated positive integers', () => {
    expect(parseCustomScale('100, 200, 400')).toEqual([100, 200, 400])
    expect(parseCustomScale(' 5 , 10 , ')).toEqual([5, 10])
  })

  it('rejects empty, zero, negative, decimal, or non-numeric custom scales', () => {
    expect(parseCustomScale('')).toBeNull()
    expect(parseCustomScale(' , , ')).toBeNull()
    expect(parseCustomScale('0, 100')).toBeNull()
    expect(parseCustomScale('-10, 20')).toBeNull()
    expect(parseCustomScale('10.5, 20')).toBeNull()
    expect(parseCustomScale('100, abc')).toBeNull()
  })
})
