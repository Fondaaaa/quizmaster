import { describe, expect, it } from 'vitest'
import {
  DEFAULT_LOCALE,
  detectBrowserLocale,
  isSupportedLocale,
  normalizeLocale,
} from './locale.util'

describe('locale.util', () => {
  it('recognizes supported locales', () => {
    expect(isSupportedLocale('en')).toBe(true)
    expect(isSupportedLocale('it')).toBe(true)
    expect(isSupportedLocale('fr')).toBe(false)
    expect(isSupportedLocale(null)).toBe(false)
  })

  it('normalizes BCP-47 region tags to base locales', () => {
    expect(normalizeLocale('it-IT')).toBe('it')
    expect(normalizeLocale('IT_ch')).toBe('it')
    expect(normalizeLocale('en-US')).toBe('en')
    expect(normalizeLocale('de-DE')).toBeNull()
    expect(normalizeLocale('')).toBeNull()
  })

  it('detects the first supported browser language', () => {
    expect(detectBrowserLocale(['fr-FR', 'it-IT', 'en-US'])).toBe('it')
    expect(detectBrowserLocale(['en-GB', 'it-IT'])).toBe('en')
    expect(detectBrowserLocale(['de-DE', 'es-ES'])).toBe(DEFAULT_LOCALE)
    expect(detectBrowserLocale([], 'it')).toBe('it')
  })
})
