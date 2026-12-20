import { useTranslation } from 'react-i18next'
import { getTeamColorClasses } from '../teamColors'
import type { TeamState } from '../types'
import { formatTriesBadge, formatUnlockHint } from './gameBoard.util'
import type { BoardSlot } from './gameBoardSlots'

export interface TileCellProps {
  slot: BoardSlot
  teamsById?: Map<number, TeamState>
  onSelectTile?: (questionId: number) => void
  onSelectOpenedTile?: (questionId: number) => void
  onSelectAnyTile?: (questionId: number) => void
  activeQuestionId: number | null
  disabled: boolean
}

const MAX_DOT_SLOTS = 5

function TriesIndicator({
  tries,
  maxTries,
  missedTeams,
  triesBadge,
  onDarkTile = false,
  fallbackOpenLabel,
}: {
  tries: number
  maxTries: number | null
  missedTeams: TeamState[]
  triesBadge: string | null
  onDarkTile?: boolean
  fallbackOpenLabel?: string
}) {
  const { t } = useTranslation()
  const canRenderDots =
    missedTeams.length > 0 &&
    missedTeams.length === tries &&
    (maxTries !== null
      ? maxTries <= MAX_DOT_SLOTS
      : missedTeams.length <= MAX_DOT_SLOTS)

  if (canRenderDots) {
    const remaining =
      maxTries !== null ? Math.max(0, maxTries - missedTeams.length) : 0
    const names = missedTeams.map((team) => team.name).join(', ')
    const missedLabel = t('board.history.missedBy', { teams: names })
    const label = triesBadge ? `${triesBadge} — ${missedLabel}` : missedLabel

    return (
      <span
        title={label}
        aria-label={label}
        className="inline-flex items-center gap-1"
      >
        {missedTeams.map((team, idx) => (
          <span
            key={`${team.id}-${idx}`}
            aria-hidden="true"
            className={
              onDarkTile
                ? `h-2 w-2 rounded-full border border-white/80 ${getTeamColorClasses(team.color).dot}`
                : `h-2 w-2 rounded-full ${getTeamColorClasses(team.color).dot}`
            }
          />
        ))}
        {Array.from({ length: remaining }, (_, idx) => (
          <span
            key={`rem-${idx}`}
            aria-hidden="true"
            className={
              onDarkTile
                ? 'h-2 w-2 rounded-full border border-white/55'
                : 'h-2 w-2 rounded-full border border-text-muted/50'
            }
          />
        ))}
      </span>
    )
  }

  if (onDarkTile) {
    return (
      <span className="rounded-full bg-category px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-category-text">
        {triesBadge ?? fallbackOpenLabel}
      </span>
    )
  }

  if (!triesBadge) {
    return null
  }

  return (
    <span className="font-mono text-[10px] font-bold uppercase text-danger">
      {triesBadge}
    </span>
  )
}

export function TileCell({
  slot,
  teamsById,
  onSelectTile,
  onSelectOpenedTile,
  onSelectAnyTile,
  activeQuestionId,
  disabled,
}: TileCellProps) {
  const { t } = useTranslation()

  if (slot.kind === 'empty') {
    return (
      <div
        aria-label={t('board.emptySlot')}
        className="flex min-h-14 items-center justify-center rounded-xl border-2 border-dashed border-border bg-surface-subtle/50 px-3 py-2 font-mono text-sm font-medium text-text-muted/60"
      >
        {slot.expectedPoints !== null ? `${slot.expectedPoints}` : '—'}
      </div>
    )
  }

  const { tile } = slot
  const isLive = activeQuestionId !== null && activeQuestionId === tile.questionId
  const triesBadge = formatTriesBadge(tile, t)
  const winnerTeam =
    tile.solvedByTeamId != null
      ? (teamsById?.get(tile.solvedByTeamId) ?? null)
      : null
  const missedTeams = (tile.attempts ?? [])
    .filter((attempt) => !attempt.correct)
    .map((attempt) => teamsById?.get(attempt.teamId))
    .filter((team): team is TeamState => team != null)

  if (tile.locked) {
    const unlockHint = formatUnlockHint(tile.unlockCondition, t)
    const label = unlockHint
      ? t('board.tileAria.lockedWithHint', {
          points: tile.points,
          hint: unlockHint,
        })
      : t('board.tileAria.locked', { points: tile.points })
    const content = (
      <>
        <span className="flex items-center gap-1 font-display text-base font-extrabold">
          <span aria-hidden="true">🔒</span>
          <span>{tile.points}</span>
        </span>
        {unlockHint && (
          <span className="max-w-full truncate font-mono text-[10px] font-bold uppercase tracking-tight text-text-muted">
            {unlockHint}
          </span>
        )}
      </>
    )

    if (onSelectAnyTile) {
      return (
        <button
          type="button"
          disabled={disabled}
          aria-label={label}
          onClick={() => onSelectAnyTile(tile.questionId)}
          className="flex min-h-14 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-border bg-surface-subtle px-2.5 py-2 text-center text-text-muted opacity-75 transition-all hover:not-disabled:border-accent hover:not-disabled:text-text hover:not-disabled:opacity-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {content}
        </button>
      )
    }

    return (
      <div
        aria-label={label}
        className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-border bg-surface-subtle px-2.5 py-2 text-center text-text-muted opacity-75"
      >
        {content}
      </div>
    )
  }

  if (isLive) {
    const onClick = onSelectAnyTile ?? onSelectOpenedTile ?? onSelectTile
    const content = (
      <>
        <span className="font-display text-xl font-extrabold leading-none sm:text-2xl">
          {tile.points}
        </span>
        <span className="rounded-full bg-white/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
          {t('board.live')}
        </span>
      </>
    )

    const liveAriaLabel = t('board.tileAria.live', { points: tile.points })

    if (onClick) {
      return (
        <button
          type="button"
          disabled={disabled}
          aria-label={liveAriaLabel}
          onClick={() => onClick(tile.questionId)}
          className="flex min-h-14 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-accent-lip bg-accent px-3 py-2 text-white shadow-[0_5px_0_var(--color-accent-lip)] transition-all hover:not-disabled:-translate-y-0.5 hover:not-disabled:bg-accent-hover active:not-disabled:translate-y-1 active:not-disabled:shadow-[0_1px_0_var(--color-accent-lip)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {content}
        </button>
      )
    }

    return (
      <div
        aria-label={liveAriaLabel}
        className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border-2 border-accent-lip bg-accent px-3 py-2 text-white shadow-[0_5px_0_var(--color-accent-lip)]"
      >
        {content}
      </div>
    )
  }

  if (tile.played) {
    const winnerClasses =
      tile.revealed && winnerTeam
        ? getTeamColorClasses(winnerTeam.color)
        : null
    const ariaLabel =
      tile.revealed && winnerTeam
        ? t('board.tileAria.solvedBy', {
            points: tile.points,
            team: winnerTeam.name,
          })
        : tile.revealed
          ? t('board.tileAria.played', { points: tile.points })
          : t('board.tileAria.exhausted', { points: tile.points })
    const playedClick =
      onSelectAnyTile ?? (tile.opened ? onSelectOpenedTile : undefined)

    const playedContent = (
      <>
        <span className="font-display text-lg font-extrabold leading-tight line-through">
          {tile.points}
        </span>
        {winnerTeam && winnerClasses && (
          <span className="inline-flex max-w-full items-center gap-1 text-[10px] font-bold leading-none">
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${winnerClasses.dot}`}
            />
            <span className="truncate">{winnerTeam.name}</span>
          </span>
        )}
        {!tile.revealed && (
          <TriesIndicator
            tries={tile.tries}
            maxTries={tile.maxTries}
            missedTeams={missedTeams}
            triesBadge={triesBadge}
          />
        )}
      </>
    )

    if (playedClick) {
      const buttonClasses = winnerClasses
        ? `flex min-h-14 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-2 ${winnerClasses.border} ${winnerClasses.bg} px-2.5 py-1.5 ${winnerClasses.text} transition-all hover:not-disabled:brightness-95 disabled:cursor-not-allowed disabled:opacity-40`
        : 'flex min-h-14 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-border bg-surface-subtle px-3 py-2 text-text-muted opacity-65 transition-all hover:not-disabled:border-accent hover:not-disabled:text-text hover:not-disabled:opacity-100 disabled:cursor-not-allowed disabled:opacity-40'

      return (
        <button
          type="button"
          disabled={disabled}
          title={winnerTeam?.name}
          aria-label={ariaLabel}
          onClick={() => playedClick(tile.questionId)}
          className={buttonClasses}
        >
          {playedContent}
        </button>
      )
    }

    const staticClasses = winnerClasses
      ? `flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border-2 ${winnerClasses.border} ${winnerClasses.bg} px-2.5 py-1.5 ${winnerClasses.text}`
      : 'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-border bg-surface-subtle px-3 py-2 text-text-muted opacity-40'

    return (
      <div
        title={winnerTeam?.name}
        aria-label={ariaLabel}
        className={staticClasses}
      >
        {playedContent}
      </div>
    )
  }

  const canClick =
    Boolean(onSelectAnyTile) ||
    Boolean(onSelectTile) ||
    (Boolean(onSelectOpenedTile) && tile.opened)
  const handleClick = onSelectAnyTile ?? onSelectTile ?? onSelectOpenedTile

  const openBadge = tile.opened && (
    <TriesIndicator
      tries={tile.tries}
      maxTries={tile.maxTries}
      missedTeams={missedTeams}
      triesBadge={triesBadge}
      onDarkTile
      fallbackOpenLabel={t('board.open')}
    />
  )

  if (canClick && handleClick) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => handleClick(tile.questionId)}
        className="flex min-h-14 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-tile-border bg-tile px-3 py-2 text-white shadow-[0_5px_0_var(--color-tile-lip)] transition-all hover:not-disabled:-translate-y-0.5 hover:not-disabled:border-accent-lip hover:not-disabled:bg-accent hover:not-disabled:shadow-[0_5px_0_var(--color-accent-lip)] active:not-disabled:translate-y-1 active:not-disabled:shadow-[0_1px_0_var(--color-accent-lip)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="font-display text-xl font-extrabold leading-none sm:text-2xl">
          {tile.points}
        </span>
        {openBadge}
      </button>
    )
  }

  return (
    <div className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-tile-border bg-tile px-3 py-2 text-white shadow-[0_5px_0_var(--color-tile-lip)]">
      <span className="font-display text-xl font-extrabold leading-none sm:text-2xl">
        {tile.points}
      </span>
      {openBadge}
    </div>
  )
}
