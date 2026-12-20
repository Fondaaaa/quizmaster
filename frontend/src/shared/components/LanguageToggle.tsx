import { useTranslation } from 'react-i18next'
import {
  changeLocale,
  getActiveLocale,
  SUPPORTED_LOCALES,
  type Locale,
} from '../i18n'

interface LanguageToggleProps {
  variant?: 'topbar' | 'surface'
}

export function LanguageToggle({ variant = 'topbar' }: LanguageToggleProps) {
  const { t, i18n } = useTranslation()
  // Read i18n.language so this component re-renders on language change
  const activeLocale: Locale =
    i18n.resolvedLanguage === 'it' || i18n.language === 'it'
      ? 'it'
      : getActiveLocale()

  const containerClasses =
    variant === 'topbar'
      ? 'inline-flex h-8 items-center rounded-xl border-2 border-white/25 bg-white/10 p-0.5'
      : 'inline-flex h-8 items-center rounded-lg border border-border bg-surface-subtle p-0.5'

  return (
    <div
      role="group"
      aria-label={t('common.languageToggle.groupLabel')}
      className={containerClasses}
    >
      {SUPPORTED_LOCALES.map((locale) => {
        const isActive = activeLocale === locale
        const label =
          locale === 'en'
            ? t('common.languageToggle.switchToEn')
            : t('common.languageToggle.switchToIt')

        const buttonClasses =
          variant === 'topbar'
            ? isActive
              ? 'inline-flex h-full cursor-pointer items-center rounded-lg bg-white px-2 font-mono text-[11px] font-bold uppercase text-topbar'
              : 'inline-flex h-full cursor-pointer items-center rounded-lg px-2 font-mono text-[11px] font-bold uppercase text-white/80 transition-colors hover:text-white'
            : isActive
              ? 'inline-flex h-full cursor-pointer items-center rounded-md bg-surface px-2 font-mono text-[11px] font-bold uppercase text-text shadow-xs'
              : 'inline-flex h-full cursor-pointer items-center rounded-md px-2 font-mono text-[11px] font-bold uppercase text-text-muted transition-colors hover:text-text'

        return (
          <button
            key={locale}
            type="button"
            onClick={() => changeLocale(locale)}
            aria-pressed={isActive}
            aria-label={label}
            title={label}
            className={buttonClasses}
          >
            {locale}
          </button>
        )
      })}
    </div>
  )
}
