import { useTranslation } from 'react-i18next'
import { Button } from '../shared/components/Button'
import type {
  QuestionKind,
  QuestionRequest,
  QuestionResponse,
} from '../shared/types'
import { QuestionEditor } from './QuestionEditor'
import { QuestionMediaPanel } from './QuestionMediaPanel'

interface QuestionCardProps {
  quizId: number
  quizDefaultType: QuestionKind
  quizDefaultPoints: number
  pointsLocked?: boolean
  question: QuestionResponse
  index: number
  totalQuestions: number
  isEditing: boolean
  isUpdating: boolean
  updateError: Error | null
  isReordering: boolean
  isDeleting: boolean
  onStartEdit: () => void
  onCancelEdit: () => void
  onUpdate: (request: QuestionRequest) => void
  onMove: (delta: -1 | 1) => void
  onDelete: () => void
}

export function QuestionCard({
  quizId,
  quizDefaultType,
  quizDefaultPoints,
  pointsLocked = false,
  question,
  index,
  totalQuestions,
  isEditing,
  isUpdating,
  updateError,
  isReordering,
  isDeleting,
  onStartEdit,
  onCancelEdit,
  onUpdate,
  onMove,
  onDelete,
}: QuestionCardProps) {
  const { t } = useTranslation()

  return (
    <li className="rounded-base border border-border bg-surface px-5 py-4">
      {isEditing ? (
        <>
          <QuestionEditor
            key={question.id}
            quizDefaultType={quizDefaultType}
            quizDefaultPoints={quizDefaultPoints}
            pointsLocked={pointsLocked}
            initialValues={question}
            submitLabel={t('master.questionCard.saveQuestion')}
            isSubmitting={isUpdating}
            error={updateError}
            onSubmit={(req) => onUpdate(req)}
            onCancel={onCancelEdit}
          />
          <QuestionMediaPanel
            quizId={quizId}
            questionId={question.id}
            media={question.media}
          />
        </>
      ) : (
        <>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="shrink-0 text-sm font-bold text-accent">
                  #{index + 1}
                </span>
                <p className="whitespace-pre-wrap text-base font-semibold">
                  {question.text}
                </p>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs text-text-muted">
                <span className="inline-block rounded bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-text">
                  {question.type
                    ? t(`question.kinds.${question.type}`)
                    : t('master.questionCard.defaultTypeSuffix', {
                        type: t(`question.kinds.${quizDefaultType}`),
                      })}
                </span>
                <span>{t('common.points', { count: question.points })}</span>
                {question.media.length > 0 && (
                  <span>
                    {t('media.count', { count: question.media.length })}
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                aria-label={t('master.questionCard.moveUpAria', {
                  number: index + 1,
                })}
                disabled={index === 0 || isReordering}
                onClick={() => onMove(-1)}
              >
                ↑
              </Button>
              <Button
                variant="secondary"
                size="sm"
                aria-label={t('master.questionCard.moveDownAria', {
                  number: index + 1,
                })}
                disabled={index === totalQuestions - 1 || isReordering}
                onClick={() => onMove(1)}
              >
                ↓
              </Button>
              <Button variant="secondary" size="sm" onClick={onStartEdit}>
                {t('common.edit')}
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={isDeleting}
                onClick={onDelete}
              >
                {t('common.delete')}
              </Button>
            </div>
          </div>

          {question.options.length > 0 && (
            <ul className="mt-3 flex list-none flex-col gap-1.5 p-0">
              {question.options.map((opt) => (
                <li
                  key={opt.id}
                  className={
                    opt.correct
                      ? 'flex items-baseline gap-2 rounded-md bg-success-bg px-2.5 py-1.5 text-sm font-semibold text-success'
                      : 'flex items-baseline gap-2 rounded-md bg-surface-subtle px-2.5 py-1.5 text-sm'
                  }
                >
                  <span className="font-mono text-xs opacity-85">
                    {opt.id}.
                  </span>
                  <span>{opt.text}</span>
                  {opt.correct && <span>✓</span>}
                </li>
              ))}
            </ul>
          )}

          {question.explanation && (
            <p className="mt-2.5 text-sm text-text-muted">
              <strong>{t('master.questionCard.explanationLabel')}</strong>{' '}
              {question.explanation}
            </p>
          )}

          <QuestionMediaPanel
            quizId={quizId}
            questionId={question.id}
            media={question.media}
          />
        </>
      )}
    </li>
  )
}
