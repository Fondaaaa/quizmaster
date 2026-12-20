import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { LanguageToggle } from '../shared/components/LanguageToggle'
import { ThemeToggle } from '../shared/components/ThemeToggle'

const NAV_LINK_ACTIVE =
  'text-sm font-bold text-white underline decoration-category decoration-2 underline-offset-4'
const NAV_LINK_INACTIVE =
  'text-sm font-bold text-white/75 no-underline transition-colors hover:text-white'

export function MasterLayout() {
  const { t } = useTranslation()
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  const isQuizzesActive =
    pathname === '/master' ||
    pathname === '/master/' ||
    pathname.startsWith('/master/quizzes')
  const isGamesActive = pathname.startsWith('/master/games')

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-4 border-topbar-lip bg-topbar px-4 py-2.5 text-white sm:px-6">
        <div className="flex items-center gap-2.5">
          <Link
            to="/master"
            className="font-display text-lg font-extrabold tracking-tight text-white no-underline hover:text-category"
          >
            {t('common.appName')}
          </Link>
          <span className="rounded-full bg-category px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-category-text">
            {t('layout.masterBadge')}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <nav className="flex items-center gap-4">
            <Link
              to="/master"
              className={isQuizzesActive ? NAV_LINK_ACTIVE : NAV_LINK_INACTIVE}
            >
              {t('layout.quizzes')}
            </Link>
            <Link
              to="/master/games"
              className={isGamesActive ? NAV_LINK_ACTIVE : NAV_LINK_INACTIVE}
            >
              {t('layout.games')}
            </Link>
            <Link
              to="/play"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-bold text-white/75 no-underline transition-colors hover:text-white"
            >
              <span>{t('layout.playerView')}</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-3.5 w-3.5 opacity-80"
              >
                <path
                  fillRule="evenodd"
                  d="M4.25 5.5a.75.75 0 0 0-.75.75v8.5c0 .414.336.75.75.75h8.5a.75.75 0 0 0 .75-.75v-4a.75.75 0 0 1 1.5 0v4A2.25 2.25 0 0 1 12.75 17h-8.5A2.25 2.25 0 0 1 2 14.75v-8.5A2.25 2.25 0 0 1 4.25 4h5a.75.75 0 0 1 0 1.5h-5Zm7.25-.75a.75.75 0 0 1 .75-.75h5a.75.75 0 0 1 .75.75v5a.75.75 0 0 1-1.5 0V6.56l-5.22 5.22a.75.75 0 1 1-1.06-1.06l5.22-5.22h-3.19a.75.75 0 0 1-.75-.75Z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>
          </nav>
          <div className="flex items-center gap-2 border-l border-white/20 pl-4">
            <LanguageToggle variant="topbar" />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[960px] flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}
