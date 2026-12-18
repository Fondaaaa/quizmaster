import { Link, Outlet } from '@tanstack/react-router'

export function MasterLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-border bg-surface px-6 py-3">
        <Link
          to="/master"
          className="text-lg font-bold text-text no-underline"
        >
          Quizmaster · Master
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link
            to="/master"
            className="font-medium text-text-muted no-underline hover:text-accent"
          >
            Quizzes
          </Link>
          <Link
            to="/master/games"
            className="font-medium text-text-muted no-underline hover:text-accent"
          >
            Games
          </Link>
          <Link
            to="/play"
            className="font-medium text-text-muted no-underline hover:text-accent"
          >
            Player View
          </Link>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-[960px] flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}
