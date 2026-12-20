import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { useGameState } from '../shared/hooks/useGameState'
import { PlayerGameView } from './PlayerGameView'

interface PlayerGameLoaderProps {
  gameId: number
  backLink: ReactNode
}

export function PlayerGameLoader({ gameId, backLink }: PlayerGameLoaderProps) {
  const { t } = useTranslation()
  const { snapshot, isLoading, error, connectionStatus } = useGameState(
    gameId,
    'player',
  )

  if (isLoading) {
    return (
      <section className="flex flex-col gap-3">
        <div>{backLink}</div>
        <div className="rounded-2xl border-2 border-border bg-surface-elevated p-6 text-center text-sm font-semibold text-text-muted shadow-[0_4px_0_var(--color-border-lip)]">
          {t('player.games.loadingGame')}
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="flex flex-col gap-3">
        <div>{backLink}</div>
        <ErrorAlert>
          {t('player.games.loadGameFailed', { message: error.message })}
        </ErrorAlert>
      </section>
    )
  }

  if (!snapshot) {
    return null
  }

  return (
    <section>
      <PlayerGameView
        snapshot={snapshot}
        connectionStatus={connectionStatus}
        backLink={backLink}
      />
    </section>
  )
}
