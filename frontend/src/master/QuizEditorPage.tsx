import { Link, useParams } from '@tanstack/react-router'
import { useState } from 'react'
import { ApiClientError } from '../shared/api'
import type {
  QuestionRequest,
  QuestionResponse,
  QuizRequest,
} from '../shared/types'
import { QuestionEditor, type PendingMediaItem } from './QuestionEditor'
import { QuestionMediaPanel } from './QuestionMediaPanel'
import { QuizForm } from './QuizForm'
import styles from './QuizEditorPage.module.css'
import { useUploadMedia } from './hooks/useMediaMutations'
import {
  useCreateQuestion,
  useDeleteQuestion,
  useUpdateQuestion,
} from './hooks/useQuestionMutations'
import {
  useQuizDetail,
  useReorderQuestions,
  useUpdateQuiz,
} from './hooks/useQuizDetail'

export function QuizEditorPage() {
  const { quizId } = useParams({ from: '/master/quizzes/$quizId' })
  const numericId = Number.parseInt(quizId, 10)
  const isValidId = Number.isInteger(numericId) && numericId > 0

  if (!isValidId) {
    return (
      <section>
        <Link to="/master" className={styles.backLink}>
          ← Back to Quizzes
        </Link>
        <div className={styles.errorBox} role="alert">
          Invalid quiz ID: {quizId}
        </div>
      </section>
    )
  }

  return <QuizEditorContent quizId={numericId} />
}

function QuizEditorContent({ quizId }: { quizId: number }) {
  const [showCreateQuestion, setShowCreateQuestion] = useState(false)
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(
    null,
  )
  const [quizSaved, setQuizSaved] = useState(false)
  const [isUploadingNewMedia, setIsUploadingNewMedia] = useState(false)
  const [createMediaError, setCreateMediaError] = useState<string | null>(null)

  const quizQuery = useQuizDetail(quizId)
  const updateQuizMutation = useUpdateQuiz(quizId)
  const reorderMutation = useReorderQuestions(quizId)
  const createQuestionMutation = useCreateQuestion(quizId)
  const updateQuestionMutation = useUpdateQuestion(quizId)
  const deleteQuestionMutation = useDeleteQuestion(quizId)
  const uploadMediaMutation = useUploadMedia(quizId)

  if (quizQuery.isLoading) {
    return (
      <section>
        <Link to="/master" className={styles.backLink}>
          ← Back to Quizzes
        </Link>
        <div className={styles.status}>Loading quiz...</div>
      </section>
    )
  }

  if (quizQuery.error) {
    const isForbidden =
      quizQuery.error instanceof ApiClientError && quizQuery.error.isForbidden
    const isNotFound =
      quizQuery.error instanceof ApiClientError &&
      quizQuery.error.status === 404

    return (
      <section>
        <Link to="/master" className={styles.backLink}>
          ← Back to Quizzes
        </Link>
        <div className={styles.errorBox} role="alert">
          {isForbidden ? (
            <>
              <strong>Master access restricted.</strong> The master panel is
              only accessible from localhost on the host PC.
            </>
          ) : isNotFound ? (
            <>Quiz #{quizId} was not found.</>
          ) : (
            <>Failed to load quiz: {quizQuery.error.message}</>
          )}
        </div>
      </section>
    )
  }

  const quiz = quizQuery.data
  if (!quiz) {
    return null
  }

  function handleUpdateQuiz(request: QuizRequest) {
    setQuizSaved(false)
    updateQuizMutation.mutate(request, {
      onSuccess: () => {
        setQuizSaved(true)
      },
    })
  }

  async function handleCreateQuestion(
    request: QuestionRequest,
    pendingMedia: PendingMediaItem[],
  ) {
    setCreateMediaError(null)
    let created: QuestionResponse
    try {
      created = await createQuestionMutation.mutateAsync(request)
    } catch {
      return
    }

    if (pendingMedia.length > 0) {
      setIsUploadingNewMedia(true)
      try {
        for (const item of pendingMedia) {
          await uploadMediaMutation.mutateAsync({
            questionId: created.id,
            file: item.file,
            role: item.role,
          })
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Media upload failed'
        setCreateMediaError(
          `Question was created, but uploading media failed: ${message}. You can retry in the question's Media section below.`,
        )
      } finally {
        setIsUploadingNewMedia(false)
      }
    }

    setShowCreateQuestion(false)
  }

  function handleUpdateQuestion(questionId: number, request: QuestionRequest) {
    updateQuestionMutation.mutate(
      { id: questionId, body: request },
      {
        onSuccess: () => {
          setEditingQuestionId(null)
        },
      },
    )
  }

  function handleDeleteQuestion(question: QuestionResponse) {
    const confirmed = window.confirm(
      `Delete question #${question.position + 1} and its media?`,
    )
    if (!confirmed) {
      return
    }
    if (editingQuestionId === question.id) {
      setEditingQuestionId(null)
    }
    deleteQuestionMutation.mutate(question.id)
  }

  function handleMoveQuestion(index: number, delta: -1 | 1) {
    if (!quiz) {
      return
    }
    const targetIndex = index + delta
    if (targetIndex < 0 || targetIndex >= quiz.questions.length) {
      return
    }
    const ids = quiz.questions.map((q) => q.id)
    const currentId = ids[index]
    const swapId = ids[targetIndex]
    if (currentId === undefined || swapId === undefined) {
      return
    }
    ids[index] = swapId
    ids[targetIndex] = currentId
    reorderMutation.mutate({ questionIds: ids })
  }

  return (
    <section>
      <Link to="/master" className={styles.backLink}>
        ← Back to Quizzes
      </Link>

      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>{quiz.name}</h1>
          <div className={styles.headerMeta}>
            <span className={styles.badge}>{quiz.type}</span>
            <span>
              {quiz.questions.length}{' '}
              {quiz.questions.length === 1 ? 'question' : 'questions'}
            </span>
            <span>Default: {quiz.settings.defaultPoints} pts</span>
          </div>
        </div>
      </div>

      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Quiz Details</h2>
          {quizSaved && <span className={styles.savedNotice}>Saved</span>}
        </div>
        <QuizForm
          key={quiz.id}
          initialValues={{
            name: quiz.name,
            description: quiz.description,
            type: quiz.type,
            defaultPoints: quiz.settings.defaultPoints,
          }}
          submitLabel="Save Changes"
          isSubmitting={updateQuizMutation.isPending}
          error={updateQuizMutation.error}
          onSubmit={handleUpdateQuiz}
        />
      </div>

      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>
          Questions ({quiz.questions.length})
        </h2>
        <button
          type="button"
          className={styles.primaryBtn}
          onClick={() => {
            createQuestionMutation.reset()
            setShowCreateQuestion((prev) => !prev)
          }}
        >
          {showCreateQuestion ? 'Close' : 'Add Question'}
        </button>
      </div>

      {showCreateQuestion && (
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h3 className={styles.panelTitle}>New Question</h3>
          </div>
          <QuestionEditor
            quizDefaultType={quiz.type}
            quizDefaultPoints={quiz.settings.defaultPoints}
            submitLabel="Add Question"
            isSubmitting={
              createQuestionMutation.isPending || isUploadingNewMedia
            }
            error={createQuestionMutation.error}
            onSubmit={(req, media) => {
              void handleCreateQuestion(req, media)
            }}
            onCancel={() => setShowCreateQuestion(false)}
          />
        </div>
      )}

      {createMediaError && (
        <div className={styles.errorBox} role="alert">
          {createMediaError}
        </div>
      )}

      {reorderMutation.error && (
        <div className={styles.errorBox} role="alert">
          Failed to reorder questions: {reorderMutation.error.message}
        </div>
      )}

      {deleteQuestionMutation.error && (
        <div className={styles.errorBox} role="alert">
          Failed to delete question: {deleteQuestionMutation.error.message}
        </div>
      )}

      {quiz.questions.length === 0 ? (
        <div className={styles.empty}>
          No questions yet. Click <strong>Add Question</strong> to add the first
          one.
        </div>
      ) : (
        <ol className={styles.questionList}>
          {quiz.questions.map((question, index) => {
            const isEditing = editingQuestionId === question.id

            return (
              <li key={question.id} className={styles.questionCard}>
                {isEditing ? (
                  <>
                    <QuestionEditor
                      key={question.id}
                      quizDefaultType={quiz.type}
                      quizDefaultPoints={quiz.settings.defaultPoints}
                      initialValues={question}
                      submitLabel="Save Question"
                      isSubmitting={updateQuestionMutation.isPending}
                      error={updateQuestionMutation.error}
                      onSubmit={(req) => handleUpdateQuestion(question.id, req)}
                      onCancel={() => {
                        updateQuestionMutation.reset()
                        setEditingQuestionId(null)
                      }}
                    />
                    <QuestionMediaPanel
                      quizId={quiz.id}
                      questionId={question.id}
                      media={question.media}
                    />
                  </>
                ) : (
                  <>
                    <div className={styles.questionTop}>
                      <div className={styles.questionMain}>
                        <div className={styles.questionHeading}>
                          <span className={styles.position}>#{index + 1}</span>
                          <p className={styles.questionText}>{question.text}</p>
                        </div>

                        <div className={styles.meta}>
                          <span className={styles.badge}>
                            {question.type ?? `${quiz.type} (default)`}
                          </span>
                          <span>{question.points} pts</span>
                          {question.media.length > 0 && (
                            <span>
                              {question.media.length}{' '}
                              {question.media.length === 1
                                ? 'media item'
                                : 'media items'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className={styles.cardActions}>
                        <button
                          type="button"
                          className={styles.iconBtn}
                          aria-label={`Move question ${index + 1} up`}
                          disabled={index === 0 || reorderMutation.isPending}
                          onClick={() => handleMoveQuestion(index, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className={styles.iconBtn}
                          aria-label={`Move question ${index + 1} down`}
                          disabled={
                            index === quiz.questions.length - 1 ||
                            reorderMutation.isPending
                          }
                          onClick={() => handleMoveQuestion(index, 1)}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => {
                            updateQuestionMutation.reset()
                            setEditingQuestionId(question.id)
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={styles.dangerBtn}
                          disabled={deleteQuestionMutation.isPending}
                          onClick={() => handleDeleteQuestion(question)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {question.options.length > 0 && (
                      <ul className={styles.optionsList}>
                        {question.options.map((opt) => (
                          <li
                            key={opt.id}
                            className={`${styles.optionItem} ${
                              opt.correct ? styles.optionItemCorrect : ''
                            }`}
                          >
                            <span className={styles.optionCode}>{opt.id}.</span>
                            <span>{opt.text}</span>
                            {opt.correct && <span>✓</span>}
                          </li>
                        ))}
                      </ul>
                    )}

                    {question.explanation && (
                      <p className={styles.explanation}>
                        <strong>Explanation:</strong> {question.explanation}
                      </p>
                    )}

                    <QuestionMediaPanel
                      quizId={quiz.id}
                      questionId={question.id}
                      media={question.media}
                    />
                  </>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
