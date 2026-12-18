import { useState, type FormEvent } from 'react'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { getErrorDetails } from '../shared/error.util'
import type {
  CategoryDetail,
  CategoryRequest,
  QuestionKind,
  QuestionRequest,
  QuestionResponse,
} from '../shared/types'
import { QuestionCard } from './QuestionCard'
import { QuestionEditor } from './QuestionEditor'
import type { PendingMediaItem } from './media.util'

const INPUT_CLASSES =
  'rounded-base border border-border bg-surface px-2.5 py-2 text-text'

interface CategoryFormProps {
  initialValues?: {
    name: string
    description: string | null
    type: QuestionKind
    defaultPoints: number
  }
  pointsLocked?: boolean
  hasPointScale?: boolean
  submitLabel: string
  isSubmitting: boolean
  error: Error | null
  onSubmit: (request: CategoryRequest) => void
  onCancel: () => void
}

export function CategoryForm({
  initialValues,
  pointsLocked = false,
  hasPointScale = false,
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  onCancel,
}: CategoryFormProps) {
  const [name, setName] = useState(initialValues?.name ?? '')
  const [description, setDescription] = useState(
    initialValues?.description ?? '',
  )
  const [type, setType] = useState<QuestionKind>(
    initialValues?.type ?? 'MULTIPLE_CHOICE',
  )
  const [defaultPoints, setDefaultPoints] = useState(
    String(initialValues?.defaultPoints ?? 1),
  )

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedPoints = Number.parseInt(defaultPoints, 10)
    onSubmit({
      name: name.trim(),
      description: description.trim() === '' ? null : description.trim(),
      type,
      defaultPoints: pointsLocked
        ? (initialValues?.defaultPoints ?? 1)
        : Number.isNaN(parsedPoints) || parsedPoints < 1
          ? 1
          : parsedPoints,
    })
  }

  const errorDetails = getErrorDetails(error)

  return (
    <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold text-text">
            Category Name
            <input
              className={`${INPUT_CLASSES} mt-1 w-full font-normal`}
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. European Capitals"
            />
          </label>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold text-text">
            Description (optional)
            <input
              className={`${INPUT_CLASSES} mt-1 w-full font-normal`}
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short hint or subtitle"
            />
          </label>
        </div>
      </div>

      <div
        className={
          pointsLocked
            ? 'grid grid-cols-1 gap-3'
            : 'grid grid-cols-1 gap-3 sm:grid-cols-2'
        }
      >
        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold text-text">
            Default Question Type
            <select
              className={`${INPUT_CLASSES} mt-1 w-full font-normal`}
              value={type}
              onChange={(e) => setType(e.target.value as QuestionKind)}
            >
              <option value="MULTIPLE_CHOICE">Multiple Choice</option>
              <option value="OPEN">Open</option>
            </select>
          </label>
        </div>

        {!pointsLocked && (
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-text">
              {hasPointScale ? 'Fallback Points' : 'Default Points'}
              <input
                className={`${INPUT_CLASSES} mt-1 w-full font-normal`}
                type="number"
                min={1}
                step={1}
                required
                value={defaultPoints}
                onChange={(e) => setDefaultPoints(e.target.value)}
              />
            </label>
          </div>
        )}
      </div>

      {error && <ErrorAlert details={errorDetails}>{error.message}</ErrorAlert>}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  )
}

interface CategorySectionProps {
  quizId: number
  category: CategoryDetail
  index: number
  totalCategories: number
  pointScale: number[]
  strictShape: boolean
  isUpdatingCategory: boolean
  updateCategoryError: Error | null
  isReorderingCategories: boolean
  isDeletingCategory: boolean
  isCreatingQuestion: boolean
  createQuestionError: Error | null
  editingQuestionId: number | null
  isUpdatingQuestion: boolean
  updateQuestionError: Error | null
  isReorderingQuestions: boolean
  isDeletingQuestion: boolean
  onUpdateCategory: (
    categoryId: number,
    request: CategoryRequest,
    onDone: () => void,
  ) => void
  onMoveCategory: (delta: -1 | 1) => void
  onDeleteCategory: () => void
  onCreateQuestion: (
    categoryId: number,
    request: QuestionRequest,
    pendingMedia: PendingMediaItem[],
    onDone: () => void,
  ) => void
  onStartEditQuestion: (questionId: number) => void
  onCancelEditQuestion: () => void
  onUpdateQuestion: (questionId: number, request: QuestionRequest) => void
  onMoveQuestion: (index: number, delta: -1 | 1) => void
  onDeleteQuestion: (question: QuestionResponse) => void
}

export function CategorySection({
  quizId,
  category,
  index,
  totalCategories,
  pointScale,
  strictShape,
  isUpdatingCategory,
  updateCategoryError,
  isReorderingCategories,
  isDeletingCategory,
  isCreatingQuestion,
  createQuestionError,
  editingQuestionId,
  isUpdatingQuestion,
  updateQuestionError,
  isReorderingQuestions,
  isDeletingQuestion,
  onUpdateCategory,
  onMoveCategory,
  onDeleteCategory,
  onCreateQuestion,
  onStartEditQuestion,
  onCancelEditQuestion,
  onUpdateQuestion,
  onMoveQuestion,
  onDeleteQuestion,
}: CategorySectionProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [isEditingCategory, setIsEditingCategory] = useState(false)
  const [showCreateQuestion, setShowCreateQuestion] = useState(false)

  const hasPointScale = pointScale.length > 0
  const isPointsLocked = strictShape && hasPointScale
  const isStrictFull =
    isPointsLocked && category.questions.length >= pointScale.length

  const nextSlotDefaultPoints =
    pointScale[category.questions.length] ?? category.defaultPoints

  return (
    <div className="rounded-base border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-subtle/40 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <button
            type="button"
            aria-label={collapsed ? 'Expand category' : 'Collapse category'}
            onClick={() => setCollapsed((prev) => !prev)}
            className="mt-0.5 cursor-pointer rounded px-1.5 py-0.5 text-sm text-text-muted hover:bg-surface-subtle hover:text-text"
          >
            {collapsed ? '▸' : '▾'}
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-text">
                {category.name}
              </h3>
              <span className="rounded bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-text">
                {category.type}
              </span>
              {!isPointsLocked && (
                <span className="text-xs text-text-muted">
                  {hasPointScale ? 'Fallback' : 'Default'}:{' '}
                  {category.defaultPoints} pts
                </span>
              )}
              <span className="text-xs text-text-muted">
                ·{' '}
                {pointScale.length > 0
                  ? `${category.questions.length} / ${pointScale.length} slots`
                  : `${category.questions.length} ${
                      category.questions.length === 1
                        ? 'question'
                        : 'questions'
                    }`}
              </span>
            </div>
            {category.description && (
              <p className="mt-0.5 text-xs text-text-muted">
                {category.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="secondary"
            size="xs"
            disabled={index === 0 || isReorderingCategories}
            onClick={() => onMoveCategory(-1)}
          >
            ↑
          </Button>
          <Button
            variant="secondary"
            size="xs"
            disabled={index === totalCategories - 1 || isReorderingCategories}
            onClick={() => onMoveCategory(1)}
          >
            ↓
          </Button>
          <Button
            variant="secondary"
            size="xs"
            onClick={() => setIsEditingCategory((prev) => !prev)}
          >
            {isEditingCategory ? 'Close' : 'Edit'}
          </Button>
          <Button
            variant="primary"
            size="xs"
            disabled={isStrictFull && !showCreateQuestion}
            title={
              isStrictFull
                ? `Strict grid limit (${pointScale.length}) reached`
                : undefined
            }
            onClick={() => {
              setCollapsed(false)
              setShowCreateQuestion((prev) => !prev)
            }}
          >
            {showCreateQuestion ? 'Cancel' : '+ Question'}
          </Button>
          <Button
            variant="danger"
            size="xs"
            disabled={isDeletingCategory}
            onClick={onDeleteCategory}
          >
            Delete
          </Button>
        </div>
      </div>

      {isEditingCategory && (
        <div className="border-b border-border bg-surface-subtle/20 p-4">
          <CategoryForm
            initialValues={{
              name: category.name,
              description: category.description,
              type: category.type,
              defaultPoints: category.defaultPoints,
            }}
            pointsLocked={isPointsLocked}
            hasPointScale={hasPointScale}
            submitLabel="Save Category"
            isSubmitting={isUpdatingCategory}
            error={updateCategoryError}
            onSubmit={(req) =>
              onUpdateCategory(category.id, req, () =>
                setIsEditingCategory(false),
              )
            }
            onCancel={() => setIsEditingCategory(false)}
          />
        </div>
      )}

      {!collapsed && (
        <div className="p-4">
          {showCreateQuestion && (
            <div className="mb-4 rounded-base border border-border bg-surface-subtle/20 p-4">
              <h4 className="mb-3 text-sm font-semibold text-text">
                New Question in {category.name}
              </h4>
              <QuestionEditor
                quizDefaultType={category.type}
                quizDefaultPoints={nextSlotDefaultPoints}
                pointsLocked={isPointsLocked}
                submitLabel="Add Question"
                isSubmitting={isCreatingQuestion}
                error={createQuestionError}
                onSubmit={(req, media) =>
                  onCreateQuestion(category.id, req, media, () =>
                    setShowCreateQuestion(false),
                  )
                }
                onCancel={() => setShowCreateQuestion(false)}
              />
            </div>
          )}

          {category.questions.length === 0 ? (
            <div className="rounded-base border border-dashed border-border p-4 text-center text-sm text-text-muted">
              No questions in this category yet.
            </div>
          ) : (
            <ol className="flex list-none flex-col gap-3 p-0">
              {category.questions.map((question, qIndex) => (
                <QuestionCard
                  key={question.id}
                  quizId={quizId}
                  quizDefaultType={category.type}
                  quizDefaultPoints={
                    pointScale[qIndex] ?? category.defaultPoints
                  }
                  pointsLocked={isPointsLocked}
                  question={question}
                  index={qIndex}
                  totalQuestions={category.questions.length}
                  isEditing={editingQuestionId === question.id}
                  isUpdating={isUpdatingQuestion}
                  updateError={updateQuestionError}
                  isReordering={isReorderingQuestions}
                  isDeleting={isDeletingQuestion}
                  onStartEdit={() => onStartEditQuestion(question.id)}
                  onCancelEdit={onCancelEditQuestion}
                  onUpdate={(req) => onUpdateQuestion(question.id, req)}
                  onMove={(delta) => onMoveQuestion(qIndex, delta)}
                  onDelete={() => onDeleteQuestion(question)}
                />
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  )
}
