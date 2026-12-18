import { describe, expect, it } from 'vitest'
import { parsePositiveIntId } from './route.util'

describe('parsePositiveIntId', () => {
  it('parses positive integer strings', () => {
    expect(parsePositiveIntId('1')).toBe(1)
    expect(parsePositiveIntId('42')).toBe(42)
  })

  it('returns null for zero, negative, or non-numeric values', () => {
    expect(parsePositiveIntId('0')).toBeNull()
    expect(parsePositiveIntId('-5')).toBeNull()
    expect(parsePositiveIntId('abc')).toBeNull()
    expect(parsePositiveIntId('')).toBeNull()
  })
})
