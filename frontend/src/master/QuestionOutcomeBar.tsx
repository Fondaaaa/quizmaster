import { useTranslation } from 'react-i18next'
import { getTeamColorClasses } from '../shared/teamColors'
import type { TeamColor } from '../shared/types'

interface QuestionOutcomeBarProps {
  disabled: boolean
  activeTeamName?: string | null
  activeTeamColor?: TeamColor | null
  questionPoints?: number | null
  hasMultipleTeams?: boolean
  onCorrect: () => void
  onWrong: () => void
}

export function QuestionOutcomeBar({
  disabled,
  activeTeamName,
  activeTeamColor,
  questionPoints,
  hasMultipleTeams,
  onCorrect,
  onWrong,
}: QuestionOutcomeBarProps) {
  const { t } = useTranslation()
  const activeColorClasses = activeTeamColor
    ? getTeamColorClasses(activeTeamColor)
    : null
  const correctLabel =
    activeTeamName && questionPoints != null
      ? t('master.outcome.correctWithTeam', {
          points: questionPoints,
          team: activeTeamName,
        })
      : t('master.outcome.correct')
  const wrongLabel = hasMultipleTeams
    ? t('master.outcome.wrongNextTurn')
    : t('master.outcome.wrong')

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-base border border-border bg-surface p-4">
      <button
        type="button"
        disabled={disabled}
        onClick={onCorrect}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-success bg-success px-4 py-2.5 text-sm font-bold text-white transition-all cursor-pointer hover:not-disabled:opacity-90 active:not-disabled:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {activeColorClasses && (
          <span
            aria-hidden="true"
            className={`h-3 w-3 shrink-0 rounded-full border border-white/80 ${activeColorClasses.dot}`}
          />
        )}
        <span>{correctLabel}</span>
      </button>
      <button
        type="button"
        disabled={disabled}
        title={t('master.outcome.wrongTitle')}
        onClick={onWrong}
        className="inline-flex flex-1 items-center justify-center rounded-xl border-2 border-danger bg-danger px-4 py-2.5 text-sm font-bold text-white transition-all cursor-pointer hover:not-disabled:bg-danger-hover active:not-disabled:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {wrongLabel}
      </button>
    </div>
  )
}
