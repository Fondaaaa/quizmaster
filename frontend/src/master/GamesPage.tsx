import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ApiClientError } from '../shared/api'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import type { CreateGameRequest } from '../shared/types'
import { CreateGameForm } from './CreateGameForm'
import { useActiveGames, useCreateGame } from './hooks/useActiveGames'
import { useQuizzes } from './hooks/useQuizzes'

export function GamesPage() {
  const navigate = useNavigate()
  const [showCreate, setShowCreate] = useState(false)
  const gamesQuery = useActiveGames()
  const quizzesQuery = useQuizzes()
  const createGameMutation = useCreateGame()

  function handleCreate(request: CreateGameRequest) {
    createGameMutation.mutate(request, {
      onSuccess: (created) => {
        setShowCreate(false)
        void navigate({
          to: '/master/games/$gameId',
          params: { gameId: String(created.id) },
        })
      },
    })
  }

  if (gamesQuery.isLoading || quizzesQuery.isLoading) {
    return (
      <div className="rounded-base border border-border bg-surface p-6 text-center text-text-muted">
        Loading games...
      </div>
    )
  }

  const loadError = quizzesQuery.error ?? gamesQuery.error
  if (loadError) {
    if (loadError instanceof ApiClientError && loadError.isForbidden) {
      return (
        <ErrorAlert>
          <strong>Master access restricted.</strong> The master panel is only
          accessible from localhost on the host PC.
        </ErrorAlert>
      )
    }

    return (
      <ErrorAlert>Failed to load games: {loadError.message}</ErrorAlert>
    )
  }

  const games = gamesQuery.data ?? []
  const quizzes = quizzesQuery.data ?? []

  return (
    <section>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Active Games</h1>
        <Button
          variant="primary"
          onClick={() => {
            createGameMutation.reset()
            setShowCreate((prev) => !prev)
          }}
        >
          {showCreate ? 'Close' : 'New Game'}
        </Button>
      </div>

      {showCreate && (
        <div className="mb-5 rounded-base border border-border bg-surface p-5">
          <h2 className="mb-4 text-lg font-semibold">Start a Game</h2>
          <CreateGameForm
            quizzes={quizzes}
            isSubmitting={createGameMutation.isPending}
            error={createGameMutation.error}
            onSubmit={handleCreate}
            onCancel={() => setShowCreate(false)}
          />
        </div>
      )}

      {games.length === 0 ? (
        <div className="rounded-base border border-border bg-surface p-6 text-center text-text-muted">
          No active games right now. Click <strong>New Game</strong> to launch
          one.
        </div>
      ) : (
        <ul className="flex list-none flex-col gap-3 p-0">
          {games.map((game) => (
            <li
              key={game.id}
              className="flex items-center justify-between gap-4 rounded-base border border-border bg-surface px-5 py-4"
            >
              <div className="min-w-0 flex-1">
                <Link
                  to="/master/games/$gameId"
                  params={{ gameId: String(game.id) }}
                  className="text-base font-semibold text-text no-underline hover:text-accent hover:underline"
                >
                  {game.quizName}
                </Link>
                <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs text-text-muted">
                  <span className="inline-block rounded bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-text">
                    {game.status}
                  </span>
                  <span>{game.mode}</span>
                  <span>
                    {game.teamCount}{' '}
                    {game.teamCount === 1 ? 'team' : 'teams'}
                  </span>
                  <span>
                    Started {new Date(game.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  to="/master/games/$gameId"
                  params={{ gameId: String(game.id) }}
                  className="rounded-base border border-border px-3 py-1.5 text-sm font-medium text-text no-underline transition-colors hover:border-accent hover:text-accent"
                >
                  Open
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
