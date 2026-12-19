import { Link, useNavigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { exportQuizUrl } from '../shared/api'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { isForbiddenError } from '../shared/error.util'
import type { QuizRequest, QuizSummary } from '../shared/types'
import { QuizForm } from './QuizForm'
import {
  useCreateQuiz,
  useDeleteQuiz,
  useImportQuiz,
  useQuizzes,
} from './hooks/useQuizzes'

export function QuizListPage() {
  const navigate = useNavigate()
  const [showCreate, setShowCreate] = useState(false)
  const importInputRef = useRef<HTMLInputElement | null>(null)
  const quizzesQuery = useQuizzes()
  const createQuizMutation = useCreateQuiz()
  const deleteQuizMutation = useDeleteQuiz()
  const importQuizMutation = useImportQuiz()

  function handleImportFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) {
      return
    }
    importQuizMutation.mutate(file, {
      onSuccess: (imported) => {
        void navigate({
          to: '/master/quizzes/$quizId',
          params: { quizId: String(imported.id) },
        })
      },
    })
  }

  function handleCreate(request: QuizRequest) {
    createQuizMutation.mutate(request, {
      onSuccess: (created) => {
        setShowCreate(false)
        void navigate({
          to: '/master/quizzes/$quizId',
          params: { quizId: String(created.id) },
        })
      },
    })
  }

  function handleDelete(quiz: QuizSummary) {
    const confirmed = window.confirm(
      `Delete "${quiz.name}" and all its questions and media?`,
    )
    if (!confirmed) {
      return
    }
    deleteQuizMutation.mutate(quiz.id)
  }

  if (quizzesQuery.isLoading) {
    return (
      <div className="rounded-base border border-border bg-surface p-6 text-center text-text-muted">
        Loading quizzes...
      </div>
    )
  }

  if (quizzesQuery.error) {
    if (isForbiddenError(quizzesQuery.error)) {
      return (
        <ErrorAlert>
          <strong>Master access restricted.</strong> The master panel is only
          accessible from localhost on the host PC.
        </ErrorAlert>
      )
    }

    return (
      <ErrorAlert>
        Failed to load quizzes: {quizzesQuery.error.message}
      </ErrorAlert>
    )
  }

  const quizzes = quizzesQuery.data ?? []

  return (
    <section>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Quizzes</h1>
        <div className="flex items-center gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept=".zip,application/zip"
            className="hidden"
            onChange={handleImportFileChange}
          />
          <Button
            variant="secondary"
            disabled={importQuizMutation.isPending}
            onClick={() => {
              importQuizMutation.reset()
              importInputRef.current?.click()
            }}
          >
            {importQuizMutation.isPending ? 'Importing...' : 'Import Quiz'}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              createQuizMutation.reset()
              setShowCreate((prev) => !prev)
            }}
          >
            {showCreate ? 'Close' : 'New Quiz'}
          </Button>
        </div>
      </div>

      {importQuizMutation.error && (
        <ErrorAlert className="mb-4">
          Failed to import quiz: {importQuizMutation.error.message}
        </ErrorAlert>
      )}

      {showCreate && (
        <div className="mb-5 rounded-base border border-border bg-surface p-5">
          <h2 className="mb-4 text-lg font-semibold">Create Quiz</h2>
          <QuizForm
            submitLabel="Create Quiz"
            isSubmitting={createQuizMutation.isPending}
            error={createQuizMutation.error}
            onSubmit={handleCreate}
            onCancel={() => setShowCreate(false)}
          />
        </div>
      )}

      {deleteQuizMutation.error && (
        <ErrorAlert className="mb-4">
          Failed to delete quiz: {deleteQuizMutation.error.message}
        </ErrorAlert>
      )}

      {quizzes.length === 0 ? (
        <div className="rounded-base border border-border bg-surface p-6 text-center text-text-muted">
          No quizzes yet. Click <strong>New Quiz</strong> to create your first
          one.
        </div>
      ) : (
        <ul className="flex list-none flex-col gap-3 p-0">
          {quizzes.map((quiz) => (
            <li
              key={quiz.id}
              className="flex items-center justify-between gap-4 rounded-base border border-border bg-surface px-5 py-4"
            >
              <div className="min-w-0 flex-1">
                <Link
                  to="/master/quizzes/$quizId"
                  params={{ quizId: String(quiz.id) }}
                  className="text-base font-semibold text-text no-underline hover:text-accent hover:underline"
                >
                  {quiz.name}
                </Link>
                {quiz.description && (
                  <p className="mt-1 text-sm text-text-muted">
                    {quiz.description}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs text-text-muted">
                  <span>
                    {quiz.categoryCount}{' '}
                    {quiz.categoryCount === 1 ? 'category' : 'categories'}
                  </span>
                  <span>
                    {quiz.questionCount}{' '}
                    {quiz.questionCount === 1 ? 'question' : 'questions'}
                  </span>
                  {quiz.settings.pointScale.length > 0 && (
                    <span className="inline-block rounded bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-text">
                      Scale: {quiz.settings.pointScale[0]}–
                      {quiz.settings.pointScale[
                        quiz.settings.pointScale.length - 1
                      ]}{' '}
                      ({quiz.settings.pointScale.length})
                    </span>
                  )}
                  <span>
                    Created {new Date(quiz.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={exportQuizUrl(quiz.id)}
                  download
                  className="rounded-base border border-border px-3 py-1.5 text-sm font-medium text-text no-underline transition-colors hover:border-accent hover:text-accent"
                >
                  Export
                </a>
                <Link
                  to="/master/quizzes/$quizId"
                  params={{ quizId: String(quiz.id) }}
                  className="rounded-base border border-border px-3 py-1.5 text-sm font-medium text-text no-underline transition-colors hover:border-accent hover:text-accent"
                >
                  Edit
                </Link>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={deleteQuizMutation.isPending}
                  onClick={() => handleDelete(quiz)}
                >
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
