import { Link } from '@tanstack/react-router'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import type { GameMode, GameStatus } from '../shared/types'
import { usePlayerActiveGames } from './hooks/usePlayerActiveGames'

const STATUS_LABELS: Record<GameStatus, string> = {
  LOBBY: 'Lobby',
  RUNNING: 'In Progress',
  FINISHED: 'Finished',
}

const STATUS_BADGE_CLASSES: Record<GameStatus, string> = {
  LOBBY: 'bg-surface-subtle text-text',
  RUNNING: 'bg-success-bg text-success',
  FINISHED: 'bg-surface-subtle text-text-muted',
}

const MODE_LABELS: Record<GameMode, string> = {
  TEAMS: 'Teams',
  SOLO: 'Solo',
}

export function PlayPage() {
  const gamesQuery = usePlayerActiveGames()

  const games = gamesQuery.data ?? []

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold sm:text-2xl">Active Games</h1>
        <Button
          variant="secondary"
          size="sm"
          disabled={gamesQuery.isFetching}
          onClick={() => void gamesQuery.refetch()}
        >
          {gamesQuery.isFetching ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {gamesQuery.isLoading ? (
        <div className="rounded-base border border-border bg-surface p-6 text-center text-sm text-text-muted">
          Loading active games...
        </div>
      ) : gamesQuery.error ? (
        <ErrorAlert>
          Failed to load active games: {gamesQuery.error.message}
        </ErrorAlert>
      ) : games.length === 0 ? (
        <div className="rounded-base border border-border bg-surface p-6 text-center text-sm text-text-muted">
          No active games right now. Wait for the host to start one, then tap{' '}
          <strong>Refresh</strong>.
        </div>
      ) : (
        <ul className="flex list-none flex-col gap-3 p-0">
          {games.map((game) => (
            <li key={game.id}>
              <Link
                to="/play/$gameId"
                params={{ gameId: String(game.id) }}
                className="flex flex-col gap-3 rounded-base border border-border bg-surface px-4 py-4 text-text no-underline transition-colors hover:border-accent sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-base font-semibold">
                    {game.quizName}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-muted">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${STATUS_BADGE_CLASSES[game.status]}`}
                    >
                      {STATUS_LABELS[game.status]}
                    </span>
                    <span>{MODE_LABELS[game.mode]}</span>
                    <span>
                      {game.teamCount}{' '}
                      {game.mode === 'SOLO'
                        ? game.teamCount === 1
                          ? 'player'
                          : 'players'
                        : game.teamCount === 1
                          ? 'team'
                          : 'teams'}
                    </span>
                    <span>
                      Started {new Date(game.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center justify-center rounded-base bg-accent px-3.5 py-2 text-sm font-semibold text-white">
                  Watch
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
