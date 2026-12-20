export const SUPPORTED_LOCALES = ['en', 'it'] as const
export type Locale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'
export const LOCALE_STORAGE_KEY = 'quizmaster-locale'

export function isSupportedLocale(
  value: string | null | undefined,
): value is Locale {
  return value === 'en' || value === 'it'
}

export function normalizeLocale(
  raw: string | null | undefined,
): Locale | null {
  if (!raw) {
    return null
  }
  const base = raw.trim().toLowerCase().split(/[-_]/)[0]
  return isSupportedLocale(base) ? base : null
}

export function detectBrowserLocale(
  languages?: readonly string[],
  fallbackLanguage?: string,
): Locale {
  const candidates: string[] = []
  if (languages) {
    candidates.push(...languages)
  } else if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) {
      candidates.push(...navigator.languages)
    }
    if (navigator.language) {
      candidates.push(navigator.language)
    }
  }
  if (fallbackLanguage) {
    candidates.push(fallbackLanguage)
  }
  for (const candidate of candidates) {
    const matched = normalizeLocale(candidate)
    if (matched) {
      return matched
    }
  }
  return DEFAULT_LOCALE
}

export function readInitialLocale(): Locale {
  if (typeof window !== 'undefined') {
    try {
      const stored = normalizeLocale(
        window.localStorage.getItem(LOCALE_STORAGE_KEY),
      )
      if (stored) {
        return stored
      }
    } catch {
      // Ignore storage access errors
    }
  }
  return detectBrowserLocale()
}

export function persistLocale(locale: Locale): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
    } catch {
      // Ignore storage access errors
    }
  }
}
