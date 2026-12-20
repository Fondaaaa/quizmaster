import { useTranslation } from 'react-i18next'
import { Button } from '../shared/components/Button'
import { QuestionHistoryStrip } from '../shared/components/QuestionHistoryStrip'
import { QuestionViewHost } from '../shared/components/QuestionViewHost'
import type {
  GamePhase,
  QuestionAttemptView,
  QuestionView,
  TeamState,
} from '../shared/types'
import { formatTriesLabel } from './playerGame.util'

export interface PlayerQuestionDetailViewProps {
  categoryName: string | null
  question: QuestionView
  phase: GamePhase
  tries: number
  maxTries: number | null
  isLocked: boolean
  attempts?: QuestionAttemptView[]
  teams?: TeamState[]
  onBack: () => void
}

export function PlayerQuestionDetailView({
  categoryName,
  question,
  phase,
  tries,
  maxTries,
  isLocked,
  attempts = [],
  teams = [],
  onBack,
}: PlayerQuestionDetailViewProps) {
  const { t } = useTranslation()
  const triesLabel = formatTriesLabel(tries, maxTries, t)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="sm" onClick={onBack}>
          {t('player.questionDetail.backToBoard')}
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {categoryName && (
            <span className="rounded-full border-2 border-category-border bg-category px-3 py-0.5 font-display text-xs font-extrabold text-category-text">
              {categoryName}
            </span>
          )}
          {triesLabel && (
            <span className="rounded-full border-2 border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-xs font-bold text-text-muted">
              {triesLabel}
            </span>
          )}
        </div>
      </div>

      {isLocked && (
        <div className="rounded-xl border-2 border-border bg-surface-subtle px-4 py-2.5 text-center text-sm font-bold text-text-muted">
          {t('player.questionDetail.answersLockedBanner')}
        </div>
      )}

      <QuestionHistoryStrip attempts={attempts} teams={teams} />

      <div className="rounded-2xl border-2 border-border bg-surface-elevated p-4 shadow-[0_5px_0_var(--color-border-lip)] sm:p-6">
        <QuestionViewHost question={question} phase={phase} role="player" />
      </div>
    </div>
  )
}
