import { useTranslation } from 'react-i18next'
import { orderTeamsForPhase } from '../shared/gameDisplay.util'
import { getTeamColorClasses } from '../shared/teamColors'
import type { GameMode, GamePhase, TeamState } from '../shared/types'

interface PlayerScoreboardProps {
  teams: TeamState[]
  currentTeamId: number | null
  phase: GamePhase
  mode: GameMode
}

export function PlayerScoreboard({
  teams,
  currentTeamId,
  phase,
  mode,
}: PlayerScoreboardProps) {
  const { t } = useTranslation()
  const ordered = orderTeamsForPhase(teams, phase)
  const isRunning = phase !== 'LOBBY' && phase !== 'FINISHED'
  const heading =
    phase === 'FINISHED'
      ? t('player.scoreboard.finalStandings')
      : phase === 'LOBBY'
        ? mode === 'SOLO'
          ? t('player.scoreboard.playersHeading')
          : t('player.scoreboard.teamsHeading')
        : t('player.scoreboard.scoreboardHeading')

  const countLabel =
    mode === 'SOLO'
      ? t('common.playerCount', { count: teams.length })
      : t('common.teamCount', { count: teams.length })

  const emptyMessage =
    mode === 'SOLO'
      ? t('player.scoreboard.noPlayersYet')
      : t('player.scoreboard.noTeamsYet')

  const topScore =
    phase !== 'LOBBY' && ordered.length > 0 && ordered[0].score > 0
      ? ordered[0].score
      : phase === 'FINISHED' && ordered.length > 0
        ? ordered[0].score
        : null

  return (
    <div className="rounded-2xl border-2 border-border bg-surface p-4 shadow-[0_5px_0_var(--color-border-lip)] sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-extrabold tracking-tight sm:text-xl">
          {heading}
        </h2>
        <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-mono text-xs font-bold text-text-muted">
          {countLabel}
        </span>
      </div>

      {ordered.length === 0 ? (
        <p className="text-sm text-text-muted">{emptyMessage}</p>
      ) : (
        <ul className="flex list-none flex-col gap-2.5 p-0">
          {ordered.map((team, index) => {
            const isLeader = topScore !== null && team.score === topScore
            const isCurrentTurn = isRunning && team.id === currentTeamId
            const colorClasses = getTeamColorClasses(team.color)
            const rowClasses = isLeader
              ? 'flex items-center justify-between gap-3 rounded-xl border-2 border-leader-border bg-leader-bg px-3.5 py-3 shadow-[0_3px_0_var(--color-category-lip)]'
              : 'flex items-center justify-between gap-3 rounded-xl border-2 border-border bg-surface-elevated px-3.5 py-3 shadow-[0_3px_0_var(--color-border-lip)]'

            const rankClasses = isLeader
              ? 'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-category font-mono text-xs font-bold text-category-text'
              : 'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-subtle font-mono text-xs font-bold text-text-muted'

            return (
              <li key={team.id} className={rowClasses}>
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <span className={rankClasses}>{index + 1}</span>
                  <span
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 shrink-0 rounded-full ${colorClasses.dot}`}
                  />
                  <span className="truncate text-sm font-bold text-text sm:text-base">
                    {team.name}
                  </span>
                  {isCurrentTurn && (
                    <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 font-mono text-[11px] font-bold text-accent">
                      {t('player.scoreboard.turn')}
                    </span>
                  )}
                </div>
                <span className="shrink-0 font-mono text-base font-bold tabular-nums text-text sm:text-lg">
                  {team.score}{' '}
                  <span className="text-xs text-text-muted">
                    {t('common.ptsUnit')}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
