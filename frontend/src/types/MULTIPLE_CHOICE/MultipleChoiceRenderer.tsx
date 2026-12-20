import { useTranslation } from 'react-i18next'
import { MediaList } from '../../shared/components/MediaList'
import { QuestionHeader } from '../../shared/components/QuestionHeader'
import type { QuestionRendererProps } from '../registry'
import { parseMultipleChoiceData } from './parseMultipleChoiceData'

export function MultipleChoiceRenderer({ question }: QuestionRendererProps) {
  const { t } = useTranslation()
  const options = parseMultipleChoiceData(question.data)
  const questionMedia = question.media.filter((m) => m.role === 'QUESTION')
  const answerMedia = question.media.filter((m) => m.role === 'ANSWER')
  const hasRevealExtras =
    Boolean(question.explanation) || answerMedia.length > 0

  return (
    <div className="flex flex-col gap-4">
      <QuestionHeader text={question.text} points={question.points} />
      <MediaList items={questionMedia} />

      {options.length > 0 && (
        <ul className="grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
          {options.map((option) => {
            const cardClasses =
              option.correct === true
                ? 'flex items-center justify-between gap-3 rounded-xl border-2 border-success bg-success-bg px-4 py-3 text-text shadow-[0_3px_0_var(--color-success)]'
                : option.correct === false
                  ? 'flex items-center justify-between gap-3 rounded-xl border-2 border-border bg-surface px-4 py-3 text-text-muted opacity-40'
                  : 'flex items-center justify-between gap-3 rounded-xl border-2 border-border bg-surface px-4 py-3 text-text shadow-[0_3px_0_var(--color-border-lip)]'

            const badgeClasses =
              option.correct === true
                ? 'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-success font-mono text-xs font-bold uppercase text-white'
                : 'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-subtle font-mono text-xs font-bold uppercase text-text'

            return (
              <li key={option.id} className={cardClasses}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className={badgeClasses}>{option.id}</span>
                  <span className="text-sm font-bold sm:text-base">
                    {option.text}
                  </span>
                </div>
                {option.correct === true && (
                  <span className="shrink-0 rounded-full bg-success px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-white">
                    {t('question.multipleChoice.correct')}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {hasRevealExtras && (
        <div className="flex flex-col gap-3 rounded-xl border-l-4 border-success bg-success-bg p-4">
          {question.explanation && (
            <p className="text-sm font-semibold text-text">
              {question.explanation}
            </p>
          )}
          <MediaList items={answerMedia} />
        </div>
      )}
    </div>
  )
}
