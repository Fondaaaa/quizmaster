import { Link, useParams } from '@tanstack/react-router'
import { useState } from 'react'
import { exportQuizUrl } from '../shared/api'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { GameBoard } from '../shared/components/GameBoard'
import { isForbiddenError, isNotFoundError } from '../shared/error.util'
import { parsePositiveIntId } from '../shared/route.util'
import type {
  CategoryDetail,
  CategoryRequest,
  QuestionRequest,
  QuestionResponse,
  QuizRequest,
} from '../shared/types'
import { CategoryForm, CategorySection } from './CategorySection'
import { QuizForm } from './QuizForm'
import { formatUnlockRuleSummary, quizFormKey } from './quizForm.util'
import {
  useCreateCategory,
  useDeleteCategory,
  useReorderCategories,
  useUpdateCategory,
} from './hooks/useCategoryMutations'
import { useUploadMedia } from './hooks/useMediaMutations'
import {
  useCreateQuestion,
  useDeleteQuestion,
  useReorderQuestions,
  useUpdateQuestion,
} from './hooks/useQuestionMutations'
import { useQuizDetail, useUpdateQuiz } from './hooks/useQuizDetail'
import type { PendingMediaItem } from './media.util'
import {
  buildPreviewBoard,
  countQuizQuestions,
  swapAdjacentIds,
} from './quizEditorPage.util'

const BACK_LINK_CLASSES =
  'mb-3 inline-block text-sm no-underline hover:underline'

export function QuizEditorPage() {
  const { quizId } = useParams({ from: '/master/quizzes/$quizId' })
  const numericId = parsePositiveIntId(quizId)

  if (numericId === null) {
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
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit')
  const [showCreateCategory, setShowCreateCategory] = useState(false)
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(
    null,
  )
  const [quizSaved, setQuizSaved] = useState(false)
  const [isUploadingNewMedia, setIsUploadingNewMedia] = useState(false)
  const [createMediaError, setCreateMediaError] = useState<string | null>(null)

  const quizQuery = useQuizDetail(quizId)
  const updateQuizMutation = useUpdateQuiz(quizId)
  const createCategoryMutation = useCreateCategory(quizId)
  const updateCategoryMutation = useUpdateCategory(quizId)
  const deleteCategoryMutation = useDeleteCategory(quizId)
  const reorderCategoriesMutation = useReorderCategories(quizId)
  const reorderQuestionsMutation = useReorderQuestions(quizId)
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
    const isForbidden = isForbiddenError(quizQuery.error)
    const isNotFound = isNotFoundError(quizQuery.error)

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

  const totalQuestions = countQuizQuestions(quiz.categories)
  const previewBoard = buildPreviewBoard(quiz.categories)

  function handleUpdateQuiz(request: QuizRequest) {
    setQuizSaved(false)
    updateQuizMutation.mutate(request, {
      onSuccess: () => {
        setQuizSaved(true)
      },
    })
  }

  function handleCreateCategory(request: CategoryRequest) {
    createCategoryMutation.mutate(request, {
      onSuccess: () => {
        setShowCreateCategory(false)
      },
    })
  }

  function handleUpdateCategory(
    categoryId: number,
    request: CategoryRequest,
    onDone: () => void,
  ) {
    updateCategoryMutation.mutate(
      { id: categoryId, body: request },
      { onSuccess: onDone },
    )
  }

  function handleDeleteCategory(category: CategoryDetail) {
    const confirmed = window.confirm(
      `Delete category "${category.name}" and all ${category.questions.length} of its questions?`,
    )
    if (!confirmed) {
      return
    }
    deleteCategoryMutation.mutate(category.id)
  }

  function handleMoveCategory(index: number, delta: -1 | 1) {
    if (!quiz) {
      return
    }
    const nextIds = swapAdjacentIds(
      quiz.categories.map((c) => c.id),
      index,
      delta,
    )
    if (!nextIds) {
      return
    }
    reorderCategoriesMutation.mutate({ categoryIds: nextIds })
  }

  async function handleCreateQuestion(
    categoryId: number,
    request: QuestionRequest,
    pendingMedia: PendingMediaItem[],
    onDone: () => void,
  ) {
    setCreateMediaError(null)
    let created: QuestionResponse
    try {
      created = await createQuestionMutation.mutateAsync({
        categoryId,
        body: request,
      })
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

    onDone()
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

  function handleMoveQuestion(
    category: CategoryDetail,
    index: number,
    delta: -1 | 1,
  ) {
    const nextIds = swapAdjacentIds(
      category.questions.map((q) => q.id),
      index,
      delta,
    )
    if (!nextIds) {
      return
    }
    reorderQuestionsMutation.mutate({
      categoryId: category.id,
      body: { questionIds: nextIds },
    })
  }

  return (
    <section>
      <Link to="/master" className={BACK_LINK_CLASSES}>
        ← Back to Quizzes
      </Link>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{quiz.name}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-sm text-text-muted">
            <span>
              {quiz.categories.length}{' '}
              {quiz.categories.length === 1 ? 'category' : 'categories'}
            </span>
            <span>
              {totalQuestions}{' '}
              {totalQuestions === 1 ? 'question' : 'questions'}
            </span>
            {quiz.settings.pointScale.length > 0 && (
              <span className="inline-block rounded bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-text">
                Scale: {quiz.settings.pointScale.join(', ')}
              </span>
            )}
            {quiz.settings.maxTries != null && (
              <span className="inline-block rounded bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-text">
                Max tries: {quiz.settings.maxTries}
              </span>
            )}
            {quiz.settings.unlockRule && (
              <span className="inline-block rounded bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-text">
                Unlock: {formatUnlockRuleSummary(quiz.settings.unlockRule)}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={exportQuizUrl(quiz.id)}
            download
            className="rounded-base border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text no-underline transition-colors hover:border-accent hover:text-accent"
          >
            Export
          </a>
          <div
            role="group"
            aria-label="Editor view mode"
            className="inline-flex rounded-base border border-border bg-surface p-0.5 text-sm"
          >
            <button
              type="button"
              onClick={() => setViewMode('edit')}
              className={
                viewMode === 'edit'
                  ? 'cursor-pointer rounded-[6px] bg-accent px-3 py-1 font-semibold text-white'
                  : 'cursor-pointer rounded-[6px] px-3 py-1 font-medium text-text-muted hover:text-text'
              }
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={
                viewMode === 'preview'
                  ? 'cursor-pointer rounded-[6px] bg-accent px-3 py-1 font-semibold text-white'
                  : 'cursor-pointer rounded-[6px] px-3 py-1 font-medium text-text-muted hover:text-text'
              }
            >
              Board Preview
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'preview' ? (
        <div className="rounded-base border border-border bg-surface p-5">
          <p className="mb-4 text-sm text-text-muted">
            Read-only preview of how this quiz will appear on the game board.
          </p>
          <GameBoard
            categories={previewBoard}
            pointScale={quiz.settings.pointScale}
          />
        </div>
      ) : (
        <>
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
          key={quizFormKey(quiz.id, quiz.settings)}
          initialValues={{
            name: quiz.name,
            description: quiz.description,
            settings: quiz.settings,
          }}
          submitLabel="Save Changes"
          isSubmitting={updateQuizMutation.isPending}
          error={updateQuizMutation.error}
          onSubmit={handleUpdateQuiz}
        />
      </div>

      <div className="mb-3.5 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold">
          Categories ({quiz.categories.length})
        </h2>
        <Button
          variant="primary"
          onClick={() => {
            createCategoryMutation.reset()
            setShowCreateCategory((prev) => !prev)
          }}
        >
          {showCreateCategory ? 'Close' : 'Add Category'}
        </Button>
      </div>

      {showCreateCategory && (
        <div className="mb-6 rounded-base border border-border bg-surface p-5">
          <h3 className="mb-3 text-lg font-semibold">New Category</h3>
          <CategoryForm
            pointsLocked={quiz.settings.pointScale.length > 0}
            submitLabel="Add Category"
            isSubmitting={createCategoryMutation.isPending}
            error={createCategoryMutation.error}
            onSubmit={handleCreateCategory}
            onCancel={() => setShowCreateCategory(false)}
          />
        </div>
      )}

      {createMediaError && (
        <ErrorAlert className="mb-4">{createMediaError}</ErrorAlert>
      )}

      {reorderCategoriesMutation.error && (
        <ErrorAlert className="mb-4">
          Failed to reorder categories:{' '}
          {reorderCategoriesMutation.error.message}
        </ErrorAlert>
      )}

      {deleteCategoryMutation.error && (
        <ErrorAlert className="mb-4">
          Failed to delete category: {deleteCategoryMutation.error.message}
        </ErrorAlert>
      )}

      {reorderQuestionsMutation.error && (
        <ErrorAlert className="mb-4">
          Failed to reorder questions: {reorderQuestionsMutation.error.message}
        </ErrorAlert>
      )}

      {deleteQuestionMutation.error && (
        <ErrorAlert className="mb-4">
          Failed to delete question: {deleteQuestionMutation.error.message}
        </ErrorAlert>
      )}

      {quiz.categories.length === 0 ? (
        <div className="rounded-base border border-border bg-surface p-6 text-center text-text-muted">
          No categories yet. Click <strong>Add Category</strong> to create your
          first one.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {quiz.categories.map((category, index) => (
            <CategorySection
              key={category.id}
              quizId={quiz.id}
              category={category}
              index={index}
              totalCategories={quiz.categories.length}
              pointScale={quiz.settings.pointScale}
              isUpdatingCategory={updateCategoryMutation.isPending}
              updateCategoryError={updateCategoryMutation.error}
              isReorderingCategories={reorderCategoriesMutation.isPending}
              isDeletingCategory={deleteCategoryMutation.isPending}
              isCreatingQuestion={
                createQuestionMutation.isPending || isUploadingNewMedia
              }
              createQuestionError={createQuestionMutation.error}
              editingQuestionId={editingQuestionId}
              isUpdatingQuestion={updateQuestionMutation.isPending}
              updateQuestionError={updateQuestionMutation.error}
              isReorderingQuestions={reorderQuestionsMutation.isPending}
              isDeletingQuestion={deleteQuestionMutation.isPending}
              onUpdateCategory={handleUpdateCategory}
              onMoveCategory={(delta) => handleMoveCategory(index, delta)}
              onDeleteCategory={() => handleDeleteCategory(category)}
              onCreateQuestion={(catId, req, media, onDone) => {
                void handleCreateQuestion(catId, req, media, onDone)
              }}
              onStartEditQuestion={(qId) => {
                updateQuestionMutation.reset()
                setEditingQuestionId(qId)
              }}
              onCancelEditQuestion={() => {
                updateQuestionMutation.reset()
                setEditingQuestionId(null)
              }}
              onUpdateQuestion={handleUpdateQuestion}
              onMoveQuestion={(qIndex, delta) =>
                handleMoveQuestion(category, qIndex, delta)
              }
              onDeleteQuestion={handleDeleteQuestion}
            />
          ))}
        </div>
      )}
        </>
      )}
    </section>
  )
}
