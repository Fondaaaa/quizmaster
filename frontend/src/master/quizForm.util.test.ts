import { describe, expect, it } from 'vitest'
import {
  PRESET_SCALES,
  detectPreset,
  formatUnlockRuleSummary,
  parseCustomScale,
  parseOptionalPositiveInt,
  parseUnlockRuleInput,
  quizFormKey,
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

  it('parses optional positive integers for maxTries', () => {
    expect(parseOptionalPositiveInt('')).toEqual({ valid: true, value: null })
    expect(parseOptionalPositiveInt('   ')).toEqual({
      valid: true,
      value: null,
    })
    expect(parseOptionalPositiveInt('3')).toEqual({ valid: true, value: 3 })
    expect(parseOptionalPositiveInt('0')).toEqual({ valid: false })
    expect(parseOptionalPositiveInt('-2')).toEqual({ valid: false })
    expect(parseOptionalPositiveInt('2.5')).toEqual({ valid: false })
    expect(parseOptionalPositiveInt('abc')).toEqual({ valid: false })
  })

  it('validates and builds unlockRule input', () => {
    expect(parseUnlockRuleInput(false, '', 'TOTAL_SCORE', '')).toEqual({
      valid: true,
      value: null,
    })
    expect(parseUnlockRuleInput(true, '4', 'TEAM_SCORE', '300')).toEqual({
      valid: true,
      value: { fromPosition: 4, kind: 'TEAM_SCORE', threshold: 300 },
    })
    expect(parseUnlockRuleInput(true, '0', 'TOTAL_SCORE', '500').valid).toBe(
      false,
    )
    expect(
      parseUnlockRuleInput(true, '4', 'POSITIONS_CLEARED', '').valid,
    ).toBe(false)
  })

  it('formats unlock rule summaries and builds stable quiz form keys', () => {
    expect(
      formatUnlockRuleSummary({
        fromPosition: 4,
        kind: 'TOTAL_SCORE',
        threshold: 500,
      }),
    ).toBe('Pos 4+: total score ≥ 500')
    expect(
      formatUnlockRuleSummary({
        fromPosition: 3,
        kind: 'POSITIONS_CLEARED',
        threshold: 2,
      }),
    ).toBe('Pos 3+: pos 1–2 cleared')
    expect(
      formatUnlockRuleSummary({
        fromPosition: 2,
        kind: 'POSITIONS_CLEARED',
        threshold: 1,
      }),
    ).toBe('Pos 2+: pos 1 cleared')

    expect(
      quizFormKey(7, {
        pointScale: [100, 200],
        maxTries: 2,
        unlockRule: { fromPosition: 2, kind: 'TEAM_SCORE', threshold: 100 },
      }),
    ).toBe('7-100,200-2-2:TEAM_SCORE:100')
  })
})
