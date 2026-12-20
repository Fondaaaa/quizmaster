import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { en } from './en'
import { it } from './it'
import {
  DEFAULT_LOCALE,
  normalizeLocale,
  persistLocale,
  readInitialLocale,
  SUPPORTED_LOCALES,
  type Locale,
} from './locale.util'

export const resources = {
  en: { translation: en },
  it: { translation: it },
} as const

if (!i18n.isInitialized) {
  const initialLocale = readInitialLocale()
  void i18n.use(initReactI18next).init({
    resources,
    lng: initialLocale,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: [...SUPPORTED_LOCALES],
    interpolation: {
      escapeValue: false,
    },
  })
  if (typeof document !== 'undefined') {
    document.documentElement.lang = initialLocale
  }
}

export function getActiveLocale(): Locale {
  return (
    normalizeLocale(i18n.resolvedLanguage ?? i18n.language) ?? DEFAULT_LOCALE
  )
}

export function changeLocale(locale: Locale): void {
  persistLocale(locale)
  void i18n.changeLanguage(locale)
}

export { i18n, SUPPORTED_LOCALES, type Locale }
