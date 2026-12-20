import { useTranslation } from 'react-i18next'
import { MediaList } from '../../shared/components/MediaList'
import { QuestionHeader } from '../../shared/components/QuestionHeader'
import type { QuestionRendererProps } from '../registry'
import { parseOpenData } from './parseOpenData'

export function OpenRenderer({ question }: QuestionRendererProps) {
  const { t } = useTranslation()
  const answers = parseOpenData(question.data)
  const questionMedia = question.media.filter((m) => m.role === 'QUESTION')
  const answerMedia = question.media.filter((m) => m.role === 'ANSWER')
  const hasAnswerBlock =
    answers !== null || Boolean(question.explanation) || answerMedia.length > 0

  return (
    <div className="flex flex-col gap-4">
      <QuestionHeader text={question.text} points={question.points} />
      <MediaList items={questionMedia} />

      {hasAnswerBlock && (
        <div className="flex flex-col gap-3 rounded-xl border-l-4 border-success bg-success-bg p-4">
          {answers !== null && (
            <div>
              <div className="font-mono text-xs font-bold uppercase tracking-wide text-success">
                {t('question.open.answer', { count: answers.length })}
              </div>
              {answers.length === 0 ? (
                <p className="mt-1 text-sm text-text-muted">
                  {t('question.open.noPresetAnswer')}
                </p>
              ) : (
                <ul className="mt-2 flex list-none flex-wrap gap-2 p-0">
                  {answers.map((answer, index) => (
                    <li
                      key={`${answer}-${index}`}
                      className="rounded-xl border-2 border-success/40 bg-surface px-3 py-1.5 text-sm font-bold text-text"
                    >
                      {answer}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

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
