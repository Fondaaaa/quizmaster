import { Link, useNavigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exportQuizUrl } from '../shared/api'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { isForbiddenError } from '../shared/error.util'
import { getActiveLocale } from '../shared/i18n'
import type { QuizRequest, QuizSummary } from '../shared/types'
import { QuizForm } from './QuizForm'
import {
  useCreateQuiz,
  useDeleteQuiz,
  useImportQuiz,
  useQuizzes,
} from './hooks/useQuizzes'

export function QuizListPage() {
  const { t } = useTranslation()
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
      t('master.quizzes.confirmDelete', { name: quiz.name }),
    )
    if (!confirmed) {
      return
    }
    deleteQuizMutation.mutate(quiz.id)
  }

  if (quizzesQuery.isLoading) {
    return (
      <div className="rounded-base border border-border bg-surface p-6 text-center text-text-muted">
        {t('master.quizzes.loading')}
      </div>
    )
  }

  if (quizzesQuery.error) {
    if (isForbiddenError(quizzesQuery.error)) {
      return (
        <ErrorAlert>
          <strong>{t('master.common.forbiddenTitle')}</strong>{' '}
          {t('master.common.forbiddenBody')}
        </ErrorAlert>
      )
    }

    return (
      <ErrorAlert>
        {t('master.quizzes.loadFailed', { message: quizzesQuery.error.message })}
      </ErrorAlert>
    )
  }

  const quizzes = quizzesQuery.data ?? []

  return (
    <section>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{t('master.quizzes.title')}</h1>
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
            {importQuizMutation.isPending
              ? t('master.quizzes.importing')
              : t('master.quizzes.importQuiz')}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              createQuizMutation.reset()
              setShowCreate((prev) => !prev)
            }}
          >
            {showCreate ? t('common.close') : t('master.quizzes.newQuiz')}
          </Button>
        </div>
      </div>

      {importQuizMutation.error && (
        <ErrorAlert className="mb-4">
          {t('master.quizzes.importFailed', {
            message: importQuizMutation.error.message,
          })}
        </ErrorAlert>
      )}

      {showCreate && (
        <div className="mb-5 rounded-base border border-border bg-surface p-5">
          <h2 className="mb-4 text-lg font-semibold">
            {t('master.quizzes.createHeading')}
          </h2>
          <QuizForm
            submitLabel={t('master.quizzes.createHeading')}
            isSubmitting={createQuizMutation.isPending}
            error={createQuizMutation.error}
            onSubmit={handleCreate}
            onCancel={() => setShowCreate(false)}
          />
        </div>
      )}

      {deleteQuizMutation.error && (
        <ErrorAlert className="mb-4">
          {t('master.quizzes.deleteFailed', {
            message: deleteQuizMutation.error.message,
          })}
        </ErrorAlert>
      )}

      {quizzes.length === 0 ? (
        <div className="rounded-base border border-border bg-surface p-6 text-center text-text-muted">
          {t('master.quizzes.emptyPrefix')}{' '}
          <strong>{t('master.quizzes.newQuiz')}</strong>{' '}
          {t('master.quizzes.emptySuffix')}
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
                    {t('common.categoryCount', { count: quiz.categoryCount })}
                  </span>
                  <span>
                    {t('common.questionCount', { count: quiz.questionCount })}
                  </span>
                  {quiz.settings.pointScale.length > 0 && (
                    <span className="inline-block rounded bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-text">
                      {t('master.quizzes.scaleRange', {
                        min: quiz.settings.pointScale[0],
                        max: quiz.settings.pointScale[
                          quiz.settings.pointScale.length - 1
                        ],
                        count: quiz.settings.pointScale.length,
                      })}
                    </span>
                  )}
                  <span>
                    {t('master.quizzes.createdAt', {
                      date: new Date(quiz.createdAt).toLocaleDateString(
                        getActiveLocale(),
                      ),
                    })}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={exportQuizUrl(quiz.id)}
                  download
                  className="rounded-base border border-border px-3 py-1.5 text-sm font-medium text-text no-underline transition-colors hover:border-accent hover:text-accent"
                >
                  {t('common.export')}
                </a>
                <Link
                  to="/master/quizzes/$quizId"
                  params={{ quizId: String(quiz.id) }}
                  className="rounded-base border border-border px-3 py-1.5 text-sm font-medium text-text no-underline transition-colors hover:border-accent hover:text-accent"
                >
                  {t('common.edit')}
                </Link>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={deleteQuizMutation.isPending}
                  onClick={() => handleDelete(quiz)}
                >
                  {t('common.delete')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
