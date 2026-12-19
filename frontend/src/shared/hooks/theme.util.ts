export type ThemeMode = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'quizmaster-theme'

export function readInitialTheme(): ThemeMode {
  if (typeof document !== 'undefined') {
    if (document.documentElement.dataset.theme === 'dark') {
      return 'dark'
    }
  }
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
      if (stored === 'dark' || stored === 'light') {
        return stored
      }
    } catch {
      // Ignore storage access errors
    }
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark'
    }
  }
  return 'light'
}
