import { useTranslation } from 'react-i18next'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import type { TeamState } from '../shared/types'
import { usePlayerQuestionDetail } from './hooks/usePlayerQuestionDetail'
import { PlayerQuestionDetailView } from './PlayerQuestionDetailView'

interface FetchedPlayerQuestionDetailProps {
  gameId: number
  questionId: number
  seq: number
  teams: TeamState[]
  onBack: () => void
}

export function FetchedPlayerQuestionDetail({
  gameId,
  questionId,
  seq,
  teams,
  onBack,
}: FetchedPlayerQuestionDetailProps) {
  const { t } = useTranslation()
  const query = usePlayerQuestionDetail(gameId, questionId, seq)

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <Button variant="secondary" size="sm" onClick={onBack}>
            {t('player.questionDetail.backToBoard')}
          </Button>
        </div>
        <div className="rounded-2xl border-2 border-border bg-surface-elevated p-6 text-center text-sm font-semibold text-text-muted shadow-[0_4px_0_var(--color-border-lip)]">
          {t('player.questionDetail.loadingQuestion')}
        </div>
      </div>
    )
  }

  if (query.error || !query.data) {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <Button variant="secondary" size="sm" onClick={onBack}>
            {t('player.questionDetail.backToBoard')}
          </Button>
        </div>
        <ErrorAlert>
          {t('player.questionDetail.loadQuestionFailed', {
            message:
              query.error?.message ?? t('player.questionDetail.unknownError'),
          })}
        </ErrorAlert>
      </div>
    )
  }

  const detail = query.data
  return (
    <PlayerQuestionDetailView
      categoryName={detail.categoryName}
      question={detail.question}
      phase={detail.revealed ? 'REVEAL' : 'QUESTION_OPEN'}
      tries={detail.tries}
      maxTries={detail.maxTries}
      isLocked={false}
      attempts={detail.attempts}
      teams={teams}
      onBack={onBack}
    />
  )
}
