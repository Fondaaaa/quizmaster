import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { isForbiddenError } from '../shared/error.util'
import { getActiveLocale } from '../shared/i18n'
import type { CreateGameRequest } from '../shared/types'
import { CreateGameForm } from './CreateGameForm'
import { useActiveGames, useCreateGame } from './hooks/useActiveGames'
import { useQuizzes } from './hooks/useQuizzes'

export function GamesPage() {
  const { t } = useTranslation()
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
        {t('master.games.loading')}
      </div>
    )
  }

  const loadError = quizzesQuery.error ?? gamesQuery.error
  if (loadError) {
    if (isForbiddenError(loadError)) {
      return (
        <ErrorAlert>
          <strong>{t('master.common.forbiddenTitle')}</strong>{' '}
          {t('master.common.forbiddenBody')}
        </ErrorAlert>
      )
    }

    return (
      <ErrorAlert>
        {t('master.games.loadFailed', { message: loadError.message })}
      </ErrorAlert>
    )
  }

  const games = gamesQuery.data ?? []
  const quizzes = quizzesQuery.data ?? []

  return (
    <section>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{t('master.games.title')}</h1>
        <Button
          variant="primary"
          onClick={() => {
            createGameMutation.reset()
            setShowCreate((prev) => !prev)
          }}
        >
          {showCreate ? t('common.close') : t('master.games.newGame')}
        </Button>
      </div>

      {showCreate && (
        <div className="mb-5 rounded-base border border-border bg-surface p-5">
          <h2 className="mb-4 text-lg font-semibold">
            {t('master.games.startGameHeading')}
          </h2>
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
          {t('master.games.emptyPrefix')}{' '}
          <strong>{t('master.games.newGame')}</strong>{' '}
          {t('master.games.emptySuffix')}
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
                    {t(`common.gameStatus.${game.status}`)}
                  </span>
                  <span>{t(`common.gameMode.${game.mode}`)}</span>
                  <span>
                    {game.mode === 'SOLO'
                      ? t('common.playerCount', { count: game.teamCount })
                      : t('common.teamCount', { count: game.teamCount })}
                  </span>
                  <span>
                    {t('master.games.startedAt', {
                      time: new Date(game.createdAt).toLocaleTimeString(
                        getActiveLocale(),
                      ),
                    })}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  to="/master/games/$gameId"
                  params={{ gameId: String(game.id) }}
                  className="rounded-base border border-border px-3 py-1.5 text-sm font-medium text-text no-underline transition-colors hover:border-accent hover:text-accent"
                >
                  {t('master.games.open')}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
