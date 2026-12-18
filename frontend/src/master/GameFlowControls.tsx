import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import type { GameSnapshot } from '../shared/types'

interface GameFlowControlsProps {
  snapshot: GameSnapshot
  isPending: boolean
  error: Error | null
  onStart: () => void
  onLock: () => void
  onReveal: () => void
  onNext: () => void
  onFinish: () => void
}

export function GameFlowControls({
  snapshot,
  isPending,
  error,
  onStart,
  onLock,
  onReveal,
  onNext,
  onFinish,
}: GameFlowControlsProps) {
  const { phase, questionIndex, questionCount } = snapshot
  const isLastQuestion = (questionIndex ?? 0) + 1 >= questionCount
  const showEarlyFinish =
    phase !== 'FINISHED' && !(phase === 'REVEAL' && isLastQuestion)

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
                variant="primary"
                disabled={isPending}
                onClick={onReveal}
              >
                Reveal
              </Button>
            </>
          )}

          {phase === 'LOCKED' && (
            <Button variant="primary" disabled={isPending} onClick={onReveal}>
              Reveal
            </Button>
          )}

          {phase === 'REVEAL' && (
            <Button variant="primary" disabled={isPending} onClick={onNext}>
              {isLastQuestion ? 'Finish Game' : 'Next Question'}
            </Button>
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
