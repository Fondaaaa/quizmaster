import { orderTeamsForPhase } from '../shared/gameDisplay.util'
import type { GameMode, GamePhase, TeamState } from '../shared/types'

interface PlayerScoreboardProps {
  teams: TeamState[]
  phase: GamePhase
  mode: GameMode
}

export function PlayerScoreboard({
  teams,
  phase,
  mode,
}: PlayerScoreboardProps) {
  const ordered = orderTeamsForPhase(teams, phase)
  const entityPlural = mode === 'SOLO' ? 'players' : 'teams'
  const heading =
    phase === 'FINISHED'
      ? 'Final Standings'
      : phase === 'LOBBY'
        ? mode === 'SOLO'
          ? 'Players'
          : 'Teams'
        : 'Scoreboard'

  const topScore =
    phase === 'FINISHED' && ordered.length > 0 ? ordered[0].score : null

  return (
    <div className="rounded-base border border-border bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold sm:text-lg">{heading}</h2>
        <span className="text-xs text-text-muted">
          {teams.length} {teams.length === 1 ? entityPlural.slice(0, -1) : entityPlural}
        </span>
      </div>

      {ordered.length === 0 ? (
        <p className="text-sm text-text-muted">No {entityPlural} yet.</p>
      ) : (
        <ul className="flex list-none flex-col gap-2 p-0">
          {ordered.map((team, index) => {
            const isLeader = topScore !== null && team.score === topScore
            const rowClasses = isLeader
              ? 'flex items-center justify-between gap-3 rounded-base border border-success/40 bg-success-bg px-3.5 py-2.5'
              : 'flex items-center justify-between gap-3 rounded-base border border-border bg-surface-subtle/50 px-3.5 py-2.5'

            return (
              <li key={team.id} className={rowClasses}>
                <div className="flex min-w-0 items-center gap-2.5">
                  {phase !== 'LOBBY' && (
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded bg-surface text-xs font-bold text-text-muted">
                      {index + 1}
                    </span>
                  )}
                  <span className="truncate text-sm font-semibold text-text sm:text-base">
                    {team.name}
                  </span>
                </div>
                <span className="shrink-0 text-sm font-bold text-text sm:text-base">
                  {team.score} pts
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
