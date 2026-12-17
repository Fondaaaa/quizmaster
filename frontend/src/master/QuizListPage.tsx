import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ApiClientError } from '../shared/api'
import type { QuizRequest, QuizSummary } from '../shared/types'
import { QuizForm } from './QuizForm'
import styles from './QuizListPage.module.css'
import { useCreateQuiz, useDeleteQuiz, useQuizzes } from './hooks/useQuizzes'

export function QuizListPage() {
  const navigate = useNavigate()
  const [showCreate, setShowCreate] = useState(false)
  const quizzesQuery = useQuizzes()
  const createQuizMutation = useCreateQuiz()
  const deleteQuizMutation = useDeleteQuiz()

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
    return <div className={styles.status}>Loading quizzes...</div>
  }

  if (quizzesQuery.error) {
    if (
      quizzesQuery.error instanceof ApiClientError &&
      quizzesQuery.error.isForbidden
    ) {
      return (
        <div className={styles.errorBox} role="alert">
          <strong>Master access restricted.</strong> The master panel is only
          accessible from localhost on the host PC.
        </div>
      )
    }

    return (
      <div className={styles.errorBox} role="alert">
        Failed to load quizzes: {quizzesQuery.error.message}
      </div>
    )
  }

  const quizzes = quizzesQuery.data ?? []

  return (
    <section>
      <div className={styles.topBar}>
        <h1 className={styles.title}>Quizzes</h1>
        <button
          type="button"
          className={styles.primaryBtn}
          onClick={() => {
            createQuizMutation.reset()
            setShowCreate((prev) => !prev)
          }}
        >
          {showCreate ? 'Close' : 'New Quiz'}
        </button>
      </div>

      {showCreate && (
        <div className={styles.panel}>
          <h2 className={styles.panelTitle}>Create Quiz</h2>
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
        <div className={styles.errorBox} role="alert">
          Failed to delete quiz: {deleteQuizMutation.error.message}
        </div>
      )}

      {quizzes.length === 0 ? (
        <div className={styles.empty}>
          No quizzes yet. Click <strong>New Quiz</strong> to create your first
          one.
        </div>
      ) : (
        <ul className={styles.list}>
          {quizzes.map((quiz) => (
            <li key={quiz.id} className={styles.card}>
              <div className={styles.cardMain}>
                <Link
                  to="/master/quizzes/$quizId"
                  params={{ quizId: String(quiz.id) }}
                  className={styles.cardTitle}
                >
                  {quiz.name}
                </Link>
                {quiz.description && (
                  <p className={styles.description}>{quiz.description}</p>
                )}
                <div className={styles.meta}>
                  <span className={styles.badge}>{quiz.type}</span>
                  <span>
                    {quiz.questionCount}{' '}
                    {quiz.questionCount === 1 ? 'question' : 'questions'}
                  </span>
                  <span>Default: {quiz.settings.defaultPoints} pts</span>
                  <span>
                    Created {new Date(quiz.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div className={styles.cardActions}>
                <Link
                  to="/master/quizzes/$quizId"
                  params={{ quizId: String(quiz.id) }}
                  className={styles.editLink}
                >
                  Edit
                </Link>
                <button
                  type="button"
                  className={styles.dangerBtn}
                  disabled={deleteQuizMutation.isPending}
                  onClick={() => handleDelete(quiz)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
