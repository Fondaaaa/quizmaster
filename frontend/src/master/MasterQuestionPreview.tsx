import { useTranslation } from 'react-i18next'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { formatUnlockHint } from '../shared/components/gameBoard.util'
import { QuestionHistoryStrip } from '../shared/components/QuestionHistoryStrip'
import { QuestionViewHost } from '../shared/components/QuestionViewHost'
import type { BoardTileView, QuestionView, TeamState } from '../shared/types'

interface MasterQuestionPreviewProps {
  categoryName: string
  tile: BoardTileView
  teams?: TeamState[]
  question: QuestionView | null
  isLoading: boolean
  error: Error | null
  isActivating: boolean
  onBack: () => void
  onSetActive: (questionId: number) => void
}

export function MasterQuestionPreview({
  categoryName,
  tile,
  teams = [],
  question,
  isLoading,
  error,
  isActivating,
  onBack,
  onSetActive,
}: MasterQuestionPreviewProps) {
  const { t } = useTranslation()
  const unlockHint = formatUnlockHint(tile.unlockCondition, t)
  const canActivate = !tile.played && !tile.locked
  const activateLabel = tile.opened
    ? isActivating
      ? t('master.preview.reopening')
      : t('master.preview.reopenQuestion')
    : isActivating
      ? t('master.preview.revealing')
      : t('master.preview.revealQuestion')

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-base border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onBack}>
            {t('master.preview.backToBoard')}
          </Button>
          <span className="inline-block rounded-lg border border-category-border bg-category px-2.5 py-1 font-display text-xs font-extrabold text-category-text">
            {categoryName}
          </span>
          <span className="inline-block rounded-lg bg-surface-subtle px-2.5 py-1 font-mono text-xs font-bold text-text">
            {t('common.points', { count: tile.points })}
          </span>
          {(tile.maxTries !== null || tile.tries > 0) && (
            <span className="inline-block rounded-lg border border-border bg-surface-subtle px-2.5 py-1 font-mono text-xs font-bold text-text-muted">
              {tile.maxTries !== null
                ? t('master.flow.triesOfMax', {
                    tries: tile.tries,
                    maxTries: tile.maxTries,
                  })
                : t('master.flow.triesCount', { tries: tile.tries })}
            </span>
          )}
          {tile.locked && (
            <span className="inline-block rounded-lg border border-border bg-surface-subtle px-2.5 py-1 font-mono text-xs font-bold text-text-muted">
              🔒 {unlockHint ?? t('master.preview.locked')}
            </span>
          )}
          {tile.played && (
            <span className="inline-block rounded-lg bg-surface-subtle px-2.5 py-1 font-mono text-xs font-bold uppercase text-text-muted">
              {tile.revealed
                ? t('master.preview.played')
                : t('master.preview.exhausted')}
            </span>
          )}
        </div>

        {canActivate && (
          <Button
            variant="primary"
            disabled={isActivating}
            onClick={() => onSetActive(tile.questionId)}
          >
            {activateLabel}
          </Button>
        )}
      </div>

      <QuestionHistoryStrip attempts={tile.attempts} teams={teams} />

      {isLoading ? (
        <div className="rounded-base border border-border bg-surface p-6 text-center text-sm text-text-muted">
          {t('master.preview.loading')}
        </div>
      ) : error ? (
        <ErrorAlert>
          {t('master.preview.loadFailed', { message: error.message })}
        </ErrorAlert>
      ) : question ? (
        <QuestionViewHost question={question} phase="REVEAL" role="master" />
      ) : (
        <ErrorAlert>{t('master.preview.notFound')}</ErrorAlert>
      )}
    </div>
  )
}
