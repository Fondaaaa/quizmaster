import { useTranslation } from 'react-i18next'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { findBoardTile } from '../shared/components/gameBoard.util'
import { getTeamColorClasses } from '../shared/teamColors'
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
  const { t } = useTranslation()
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
    if (window.confirm(t('master.flow.confirmEarlyFinish'))) {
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
              {t('master.flow.startGame')}
            </Button>
          )}

          {isRunning && currentTeam && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1 text-xs font-bold text-accent">
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${getTeamColorClasses(currentTeam.color).dot}`}
              />
              <span>
                {t('master.flow.turnBadge', { name: currentTeam.name })}
              </span>
            </span>
          )}

          {isRunning && currentTeam && teams.length >= 2 && (
            <Button
              variant="secondary"
              size="sm"
              disabled={isPending}
              onClick={onNextTurn}
            >
              {t('master.flow.nextTurn')}
            </Button>
          )}

          {phase === 'BOARD' &&
            (allPlayed ? (
              <Button variant="primary" disabled={isPending} onClick={onFinish}>
                {t('master.flow.finishGame')}
              </Button>
            ) : (
              <span className="text-sm font-medium text-text-muted">
                {currentTeam
                  ? t('master.flow.teamTurnBoardHint', {
                      name: currentTeam.name,
                    })
                  : t('master.flow.boardHint')}
              </span>
            ))}

          {phase === 'QUESTION_OPEN' && (
            <>
              <Button
                variant="secondary"
                disabled={isPending}
                onClick={onLock}
              >
                {t('master.flow.lock')}
              </Button>
              <Button
                variant="secondary"
                disabled={isPending}
                title={t('master.flow.undoTitle')}
                onClick={() => onReturnToBoard({ recordTry: false })}
              >
                {t('master.flow.undo')}
              </Button>
            </>
          )}

          {phase === 'LOCKED' && (
            <Button
              variant="secondary"
              disabled={isPending}
              title={t('master.flow.undoTitle')}
              onClick={() => onReturnToBoard({ recordTry: false })}
            >
              {t('master.flow.undo')}
            </Button>
          )}

          {phase === 'REVEAL' && (
            <Button
              variant="primary"
              disabled={isPending}
              onClick={() => onReturnToBoard()}
            >
              {t('master.flow.nextQuestion')}
            </Button>
          )}

          {showTriesBadge && activeTile && (
            <span className="inline-block rounded-lg border border-border bg-surface-subtle px-2.5 py-1 font-mono text-xs font-bold text-text-muted">
              {activeTile.maxTries !== null
                ? t('master.flow.triesOfMax', {
                    tries: activeTile.tries,
                    maxTries: activeTile.maxTries,
                  })
                : t('master.flow.triesCount', { tries: activeTile.tries })}
            </span>
          )}

          {phase === 'FINISHED' && (
            <span className="text-sm font-medium text-text-muted">
              {t('master.flow.gameFinished')}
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
            {t('master.flow.finishGame')}
          </Button>
        )}
      </div>
    </div>
  )
}
