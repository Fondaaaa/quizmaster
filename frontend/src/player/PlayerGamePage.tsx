import { Link, useParams } from '@tanstack/react-router'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { GameBoard } from '../shared/components/GameBoard'
import { QuestionViewHost } from '../shared/components/QuestionViewHost'
import {
  CONNECTION_BADGE_CLASSES,
  CONNECTION_LABELS,
  PHASE_LABELS,
} from '../shared/gameDisplay.util'
import { useGameState } from '../shared/hooks/useGameState'
import { parsePositiveIntId } from '../shared/route.util'
import type { GameSnapshot } from '../shared/types'
import type { ConnectionStatus } from '../shared/ws'
import { PlayerScoreboard } from './PlayerScoreboard'

const BACK_LINK_CLASSES =
  'mb-3 inline-block text-sm text-text-muted no-underline hover:text-accent hover:underline'

export function PlayerGamePage() {
  const { gameId } = useParams({ from: '/play/$gameId' })
  const numericId = parsePositiveIntId(gameId)

  if (numericId === null) {
    return (
      <section>
        <Link to="/play" className={BACK_LINK_CLASSES}>
          ← Back to Active Games
        </Link>
        <ErrorAlert>Invalid game ID: {gameId}</ErrorAlert>
      </section>
    )
  }

  return <PlayerGameContent gameId={numericId} />
}

function PlayerGameContent({ gameId }: { gameId: number }) {
  const { snapshot, isLoading, error, connectionStatus } = useGameState(
    gameId,
    'player',
  )

  if (isLoading) {
    return (
      <section>
        <Link to="/play" className={BACK_LINK_CLASSES}>
          ← Back to Active Games
        </Link>
        <div className="rounded-base border border-border bg-surface p-6 text-center text-sm text-text-muted">
          Loading game...
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section>
        <Link to="/play" className={BACK_LINK_CLASSES}>
          ← Back to Active Games
        </Link>
        <ErrorAlert>Failed to load game: {error.message}</ErrorAlert>
      </section>
    )
  }

  if (!snapshot) {
    return null
  }

  return (
    <section>
      <Link to="/play" className={BACK_LINK_CLASSES}>
        ← Back to Active Games
      </Link>
      <PlayerGameView snapshot={snapshot} connectionStatus={connectionStatus} />
    </section>
  )
}

interface PlayerGameViewProps {
  snapshot: GameSnapshot
  connectionStatus: ConnectionStatus
}

export function PlayerGameView({
  snapshot,
  connectionStatus,
}: PlayerGameViewProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold sm:text-2xl">{snapshot.quizName}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-text-muted">
            <span className="inline-block rounded bg-surface-subtle px-2 py-0.5 font-semibold text-text">
              {PHASE_LABELS[snapshot.phase]}
            </span>
            {snapshot.currentCategoryName && (
              <span className="inline-block rounded bg-accent/10 px-2 py-0.5 font-semibold text-accent">
                {snapshot.currentCategoryName}
              </span>
            )}
            {snapshot.phase !== 'LOBBY' && (
              <span>
                {snapshot.playedCount} / {snapshot.questionCount} played
              </span>
            )}
          </div>
        </div>

        <span
          className={`inline-block shrink-0 rounded px-2.5 py-1 text-xs font-semibold ${CONNECTION_BADGE_CLASSES[connectionStatus]}`}
        >
          {CONNECTION_LABELS[connectionStatus]}
        </span>
      </div>

      {snapshot.phase === 'BOARD' ? (
        <div className="rounded-base border border-border bg-surface p-4 sm:p-5">
          <GameBoard
            categories={snapshot.board}
            pointScale={snapshot.pointScale}
          />
        </div>
      ) : snapshot.currentQuestion ? (
        <div className="flex flex-col gap-3">
          {snapshot.phase === 'LOCKED' && (
            <div className="rounded-base border border-border bg-surface-subtle px-4 py-2.5 text-center text-sm font-medium text-text-muted">
              Answers locked. Waiting for reveal...
            </div>
          )}
          <QuestionViewHost
            question={snapshot.currentQuestion}
            phase={snapshot.phase}
            role="player"
          />
        </div>
      ) : (
        <div className="rounded-base border border-border bg-surface p-6 text-center text-sm text-text-muted">
          {snapshot.phase === 'LOBBY'
            ? 'Waiting for the host to start the game...'
            : 'Game finished! Final standings are below.'}
        </div>
      )}

      <PlayerScoreboard
        teams={snapshot.teams}
        phase={snapshot.phase}
        mode={snapshot.mode}
      />
    </div>
  )
}
