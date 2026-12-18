import { Link, useParams } from '@tanstack/react-router'
import { useState } from 'react'
import { ApiClientError } from '../shared/api'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import type {
  QuestionRequest,
  QuestionResponse,
  QuizRequest,
} from '../shared/types'
import { QuestionCard } from './QuestionCard'
import { QuestionEditor, type PendingMediaItem } from './QuestionEditor'
import { QuizForm } from './QuizForm'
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

const BACK_LINK_CLASSES =
  'mb-3 inline-block text-sm no-underline hover:underline'

export function QuizEditorPage() {
  const { quizId } = useParams({ from: '/master/quizzes/$quizId' })
  const numericId = Number.parseInt(quizId, 10)
  const isValidId = Number.isInteger(numericId) && numericId > 0

  if (!isValidId) {
    return (
      <section>
        <Link to="/master" className={BACK_LINK_CLASSES}>
          ← Back to Quizzes
        </Link>
        <ErrorAlert>Invalid quiz ID: {quizId}</ErrorAlert>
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
        <Link to="/master" className={BACK_LINK_CLASSES}>
          ← Back to Quizzes
        </Link>
        <div className="rounded-base border border-border bg-surface p-6 text-center text-text-muted">
          Loading quiz...
        </div>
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
        <Link to="/master" className={BACK_LINK_CLASSES}>
          ← Back to Quizzes
        </Link>
        <ErrorAlert>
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
        </ErrorAlert>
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
      <Link to="/master" className={BACK_LINK_CLASSES}>
        ← Back to Quizzes
      </Link>

      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{quiz.name}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-sm text-text-muted">
            <span className="inline-block rounded bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-text">
              {quiz.type}
            </span>
            <span>
              {quiz.questions.length}{' '}
              {quiz.questions.length === 1 ? 'question' : 'questions'}
            </span>
            <span>Default: {quiz.settings.defaultPoints} pts</span>
          </div>
        </div>
      </div>

      <div className="mb-6 rounded-base border border-border bg-surface p-5">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">Quiz Details</h2>
          {quizSaved && (
            <span className="rounded bg-success-bg px-2.5 py-0.5 text-sm font-semibold text-success">
              Saved
            </span>
          )}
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

      <div className="mb-3.5 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold">
          Questions ({quiz.questions.length})
        </h2>
        <Button
          variant="primary"
          onClick={() => {
            createQuestionMutation.reset()
            setShowCreateQuestion((prev) => !prev)
          }}
        >
          {showCreateQuestion ? 'Close' : 'Add Question'}
        </Button>
      </div>

      {showCreateQuestion && (
        <div className="mb-6 rounded-base border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h3 className="text-lg font-semibold">New Question</h3>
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
        <ErrorAlert className="mb-4">{createMediaError}</ErrorAlert>
      )}

      {reorderMutation.error && (
        <ErrorAlert className="mb-4">
          Failed to reorder questions: {reorderMutation.error.message}
        </ErrorAlert>
      )}

      {deleteQuestionMutation.error && (
        <ErrorAlert className="mb-4">
          Failed to delete question: {deleteQuestionMutation.error.message}
        </ErrorAlert>
      )}

      {quiz.questions.length === 0 ? (
        <div className="rounded-base border border-border bg-surface p-6 text-center text-text-muted">
          No questions yet. Click <strong>Add Question</strong> to add the first
          one.
        </div>
      ) : (
        <ol className="flex list-none flex-col gap-3.5 p-0">
          {quiz.questions.map((question, index) => (
            <QuestionCard
              key={question.id}
              quizId={quiz.id}
              quizDefaultType={quiz.type}
              quizDefaultPoints={quiz.settings.defaultPoints}
              question={question}
              index={index}
              totalQuestions={quiz.questions.length}
              isEditing={editingQuestionId === question.id}
              isUpdating={updateQuestionMutation.isPending}
              updateError={updateQuestionMutation.error}
              isReordering={reorderMutation.isPending}
              isDeleting={deleteQuestionMutation.isPending}
              onStartEdit={() => {
                updateQuestionMutation.reset()
                setEditingQuestionId(question.id)
              }}
              onCancelEdit={() => {
                updateQuestionMutation.reset()
                setEditingQuestionId(null)
              }}
              onUpdate={(req) => handleUpdateQuestion(question.id, req)}
              onMove={(delta) => handleMoveQuestion(index, delta)}
              onDelete={() => handleDeleteQuestion(question)}
            />
          ))}
        </ol>
      )}
    </section>
  )
}
