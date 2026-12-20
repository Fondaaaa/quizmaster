import { Link, Outlet } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { LanguageToggle } from '../shared/components/LanguageToggle'
import { ThemeToggle } from '../shared/components/ThemeToggle'

export function PlayerLayout() {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b-4 border-topbar-lip bg-topbar px-4 py-2.5 text-white sm:px-6">
        <Link
          to="/play"
          className="font-display text-lg font-extrabold tracking-tight text-white no-underline hover:text-category"
        >
          {t('common.appName')}
        </Link>
        <div className="flex items-center gap-2.5">
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white/90">
            {t('layout.playerBadge')}
          </span>
          <LanguageToggle variant="topbar" />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 sm:px-6 sm:py-6">
        <Outlet />
      </main>
    </div>
  )
}
