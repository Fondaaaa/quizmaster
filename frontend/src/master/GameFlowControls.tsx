import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { findBoardTile } from '../shared/components/gameBoard.util'
import type { GameSnapshot, ReturnToBoardRequest } from '../shared/types'

interface GameFlowControlsProps {
  snapshot: GameSnapshot
  isPending: boolean
  error: Error | null
  onStart: () => void
  onLock: () => void
  onReturnToBoard: (body?: ReturnToBoardRequest) => void
  onNextTurn: () => void
  onFinish: () => void
}

export function GameFlowControls({
  snapshot,
  isPending,
  error,
  onStart,
  onLock,
  onReturnToBoard,
  onNextTurn,
  onFinish,
}: GameFlowControlsProps) {
  const { phase, playedCount, questionCount, teams, currentTeamId } = snapshot
  const allPlayed = questionCount > 0 && playedCount >= questionCount
  const showPrimaryFinish = phase === 'BOARD' && allPlayed
  const showEarlyFinish = phase !== 'FINISHED' && !showPrimaryFinish
  const isRunning = phase !== 'LOBBY' && phase !== 'FINISHED'
  const currentTeam =
    currentTeamId !== null
      ? (teams.find((t) => t.id === currentTeamId) ?? null)
      : null
  const activeTile = findBoardTile(snapshot.board, snapshot.currentQuestionId)
  const showTriesBadge =
    activeTile !== null &&
    (phase === 'QUESTION_OPEN' || phase === 'LOCKED' || phase === 'REVEAL') &&
    (activeTile.maxTries !== null || activeTile.tries > 0)

  function handleEarlyFinish() {
    if (window.confirm('Finish this game now? This cannot be undone.')) {
      onFinish()
    }
  }

  return (
    <div className="rounded-base border border-border bg-surface p-4">
      {error && <ErrorAlert className="mb-3">{error.message}</ErrorAlert>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {phase === 'LOBBY' && (
            <Button variant="primary" disabled={isPending} onClick={onStart}>
              Start Game
            </Button>
          )}

          {isRunning && currentTeam && (
            <span className="inline-flex items-center rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1 text-xs font-bold text-accent">
              Turn: {currentTeam.name}
            </span>
          )}

          {isRunning && currentTeam && teams.length >= 2 && (
            <Button
              variant="secondary"
              size="sm"
              disabled={isPending}
              onClick={onNextTurn}
            >
              Next Turn →
            </Button>
          )}

          {phase === 'BOARD' &&
            (allPlayed ? (
              <Button variant="primary" disabled={isPending} onClick={onFinish}>
                Finish Game
              </Button>
            ) : (
              <span className="text-sm font-medium text-text-muted">
                {currentTeam
                  ? `${currentTeam.name}'s turn — select a tile on the board below.`
                  : 'Select a tile on the board below.'}
              </span>
            ))}

          {phase === 'QUESTION_OPEN' && (
            <>
              <Button
                variant="secondary"
                disabled={isPending}
                onClick={onLock}
              >
                Lock
              </Button>
              <Button
                variant="secondary"
                disabled={isPending}
                title="Return to the board without recording a try or showing the answer"
                onClick={() => onReturnToBoard({ recordTry: false })}
              >
                Undo
              </Button>
            </>
          )}

          {phase === 'LOCKED' && (
            <Button
              variant="secondary"
              disabled={isPending}
              title="Return to the board without recording a try or showing the answer"
              onClick={() => onReturnToBoard({ recordTry: false })}
            >
              Undo
            </Button>
          )}

          {phase === 'REVEAL' && (
            <Button
              variant="primary"
              disabled={isPending}
              onClick={() => onReturnToBoard()}
            >
              Next Question
            </Button>
          )}

          {showTriesBadge && activeTile && (
            <span className="inline-block rounded-lg border border-border bg-surface-subtle px-2.5 py-1 font-mono text-xs font-bold text-text-muted">
              {activeTile.maxTries !== null
                ? `Tries: ${activeTile.tries}/${activeTile.maxTries}`
                : `Tries: ${activeTile.tries}`}
            </span>
          )}

          {phase === 'FINISHED' && (
            <span className="text-sm font-medium text-text-muted">
              Game finished.
            </span>
          )}
        </div>

        {showEarlyFinish && (
          <Button
            variant="danger"
            size="sm"
            disabled={isPending}
            onClick={handleEarlyFinish}
          >
            Finish Game
          </Button>
        )}
      </div>
    </div>
  )
}
