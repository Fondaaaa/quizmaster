import { MediaList } from '../../shared/components/MediaList'
import { QuestionHeader } from '../../shared/components/QuestionHeader'
import type { QuestionRendererProps } from '../registry'
import { parseMultipleChoiceData } from './parseMultipleChoiceData'

export function MultipleChoiceRenderer({ question }: QuestionRendererProps) {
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
        <ul className="grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2">
          {options.map((option) => {
            const cardClasses =
              option.correct === true
                ? 'flex items-center justify-between gap-3 rounded-base border border-success bg-success-bg px-4 py-3 text-text'
                : option.correct === false
                  ? 'flex items-center justify-between gap-3 rounded-base border border-border bg-surface px-4 py-3 text-text-muted opacity-75'
                  : 'flex items-center justify-between gap-3 rounded-base border border-border bg-surface px-4 py-3 text-text'

            return (
              <li key={option.id} className={cardClasses}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded bg-surface-subtle text-xs font-bold uppercase text-text">
                    {option.id}
                  </span>
                  <span className="text-sm font-medium sm:text-base">
                    {option.text}
                  </span>
                </div>
                {option.correct === true && (
                  <span className="shrink-0 text-xs font-semibold text-success">
                    Correct
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {hasRevealExtras && (
        <div className="flex flex-col gap-3 rounded-base border border-border bg-surface-subtle p-4">
          {question.explanation && (
            <p className="text-sm text-text">{question.explanation}</p>
          )}
          <MediaList items={answerMedia} />
        </div>
      )}
    </div>
  )
}
