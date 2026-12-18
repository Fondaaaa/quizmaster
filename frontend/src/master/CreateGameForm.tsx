import { useState, type FormEvent } from 'react'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import type {
  CreateGameRequest,
  GameMode,
  QuizSummary,
} from '../shared/types'

interface CreateGameFormProps {
  quizzes: QuizSummary[]
  isSubmitting: boolean
  error: Error | null
  onSubmit: (request: CreateGameRequest) => void
  onCancel: () => void
}

export function CreateGameForm({
  quizzes,
  isSubmitting,
  error,
  onSubmit,
  onCancel,
}: CreateGameFormProps) {
  const playableQuizzes = quizzes.filter((q) => q.questionCount > 0)
  const [quizId, setQuizId] = useState<string>(() =>
    playableQuizzes[0] ? String(playableQuizzes[0].id) : '',
  )
  const [mode, setMode] = useState<GameMode>('TEAMS')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedId = Number(quizId)
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      return
    }
    onSubmit({ quizId: parsedId, mode })
  }

  if (playableQuizzes.length === 0) {
    return (
      <p className="text-sm text-text-muted">
        Add at least one question to a quiz before starting a game.
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && <ErrorAlert>{error.message}</ErrorAlert>}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="game-quiz" className="text-sm font-medium text-text">
          Quiz
        </label>
        <select
          id="game-quiz"
          value={quizId}
          onChange={(e) => setQuizId(e.target.value)}
          className="rounded-base border border-border bg-surface px-3 py-2 text-sm text-text"
        >
          {playableQuizzes.map((quiz) => (
            <option key={quiz.id} value={quiz.id}>
              {quiz.name} ({quiz.questionCount}{' '}
              {quiz.questionCount === 1 ? 'question' : 'questions'})
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="game-mode" className="text-sm font-medium text-text">
          Mode
        </label>
        <select
          id="game-mode"
          value={mode}
          onChange={(e) => setMode(e.target.value as GameMode)}
          className="rounded-base border border-border bg-surface px-3 py-2 text-sm text-text"
        >
          <option value="TEAMS">Teams</option>
          <option value="SOLO">Solo</option>
        </select>
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? 'Creating...' : 'Create Game'}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
