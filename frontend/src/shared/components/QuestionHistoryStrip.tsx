import { useTranslation } from 'react-i18next'
import { buildTeamMap, getTeamColorClasses } from '../teamColors'
import type { QuestionAttemptView, TeamState } from '../types'

export interface QuestionHistoryStripProps {
  attempts?: QuestionAttemptView[]
  teams?: TeamState[]
}

export function QuestionHistoryStrip({
  attempts = [],
  teams = [],
}: QuestionHistoryStripProps) {
  const { t } = useTranslation()
  if (attempts.length === 0 || teams.length === 0) {
    return null
  }

  const teamsById = buildTeamMap(teams)
  const resolved = attempts
    .map((attempt) => {
      const team = teamsById.get(attempt.teamId)
      return team ? { team, correct: attempt.correct } : null
    })
    .filter(
      (item): item is { team: TeamState; correct: boolean } => item !== null,
    )

  if (resolved.length === 0) {
    return null
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs">
      <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-text-muted">
        {t('board.history.label')}
      </span>
      <ol className="flex list-none flex-wrap items-center gap-1.5 p-0">
        {resolved.map(({ team, correct }, idx) => {
          const cls = getTeamColorClasses(team.color)
          const ariaLabel = correct
            ? t('board.history.correctAria', { team: team.name })
            : t('board.history.wrongAria', { team: team.name })
          const chipClasses = correct
            ? `inline-flex items-center gap-1.5 rounded-full border ${cls.border} ${cls.bg} px-2.5 py-0.5 font-bold ${cls.text}`
            : 'inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 font-semibold text-text-muted'

          return (
            <li
              key={`${team.id}-${idx}`}
              aria-label={ariaLabel}
              className={chipClasses}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${cls.dot}`}
              />
              <span>{team.name}</span>
              <span
                aria-hidden="true"
                className={
                  correct
                    ? 'font-mono font-bold'
                    : 'font-mono font-bold text-danger'
                }
              >
                {correct ? '✓' : '✕'}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
