import { Link, Outlet } from '@tanstack/react-router'

export function PlayerLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 sm:px-6">
        <Link
          to="/play"
          className="text-lg font-bold text-text no-underline"
        >
          Quizmaster
        </Link>
        <span className="text-xs font-medium text-text-muted">Player View</span>
      </header>
      <main className="mx-auto w-full max-w-[760px] flex-1 px-4 py-5 sm:px-6 sm:py-6">
        <Outlet />
      </main>
    </div>
  )
}
