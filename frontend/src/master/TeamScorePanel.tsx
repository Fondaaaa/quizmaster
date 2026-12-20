import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import type {
  GameMode,
  GamePhase,
  QuestionView,
  ScoreAdjustmentRequest,
  TeamState,
} from '../shared/types'
import {
  orderMasterTeamsForPhase,
  parseScoreDelta,
  shuffleIds,
} from './teamScorePanel.util'

interface TeamScorePanelProps {
  teams: TeamState[]
  currentTeamId: number | null
  phase: GamePhase
  mode: GameMode
  currentQuestion: QuestionView | null
  isPending: boolean
  error: Error | null
  onAddTeam: (name: string, onSuccess: () => void) => void
  onRemoveTeam: (teamId: number) => void
  onReorderTeams: (teamIds: number[]) => void
  onSetCurrentTurn: (teamId: number) => void
  onAdjustScore: (request: ScoreAdjustmentRequest) => void
}

interface TeamScoreRowProps {
  team: TeamState
  index: number
  totalCount: number
  isActiveTurn: boolean
  canRemove: boolean
  canReorder: boolean
  canSetTurn: boolean
  canScore: boolean
  questionPoints: number
  questionId: number | null
  isPending: boolean
  onRemove: (teamId: number) => void
  onMove: (index: number, direction: -1 | 1) => void
  onSetTurn: (teamId: number) => void
  onAdjustScore: (request: ScoreAdjustmentRequest) => void
}

function TeamScoreRow({
  team,
  index,
  totalCount,
  isActiveTurn,
  canRemove,
  canReorder,
  canSetTurn,
  canScore,
  questionPoints,
  questionId,
  isPending,
  onRemove,
  onMove,
  onSetTurn,
  onAdjustScore,
}: TeamScoreRowProps) {
  const { t } = useTranslation()
  const [customDelta, setCustomDelta] = useState('')

  function handleCustomSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const delta = parseScoreDelta(customDelta)
    if (delta === null) {
      return
    }
    onAdjustScore({ teamId: team.id, delta, questionId })
    setCustomDelta('')
  }

  const rowClasses = isActiveTurn
    ? 'flex flex-wrap items-center justify-between gap-3 rounded-base border-2 border-accent bg-accent/5 px-3.5 py-2.5'
    : 'flex flex-wrap items-center justify-between gap-3 rounded-base border border-border bg-bg px-3.5 py-2.5'

  return (
    <li className={rowClasses}>
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded bg-surface-subtle font-mono text-xs font-bold text-text-muted">
          {index + 1}
        </span>
        <span className="truncate font-medium text-text">{team.name}</span>
        {isActiveTurn && (
          <span className="shrink-0 rounded bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">
            {t('master.teams.currentBadge')}
          </span>
        )}
        <span className="shrink-0 text-sm font-semibold tabular-nums text-accent">
          {t('common.points', { count: team.score })}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {canSetTurn && !isActiveTurn && (
          <Button
            variant="secondary"
            size="xs"
            disabled={isPending}
            onClick={() => onSetTurn(team.id)}
          >
            {t('master.teams.setCurrent')}
          </Button>
        )}

        {canScore && (
          <>
            <Button
              variant="primary"
              size="xs"
              disabled={isPending}
              onClick={() =>
                onAdjustScore({
                  teamId: team.id,
                  delta: questionPoints,
                  questionId,
                })
              }
            >
              +{questionPoints}
            </Button>
            <Button
              variant="secondary"
              size="xs"
              disabled={isPending}
              onClick={() =>
                onAdjustScore({ teamId: team.id, delta: -1, questionId })
              }
            >
              -1
            </Button>
            <form
              onSubmit={handleCustomSubmit}
              className="flex items-center gap-1"
            >
              <input
                type="number"
                step="1"
                value={customDelta}
                onChange={(e) => setCustomDelta(e.target.value)}
                placeholder={t('master.teams.deltaPlaceholder')}
                aria-label={t('master.teams.deltaAriaLabel', {
                  name: team.name,
                })}
                className="w-16 rounded-base border border-border bg-surface px-2 py-1 text-xs text-text"
              />
              <Button
                type="submit"
                variant="secondary"
                size="xs"
                disabled={isPending || parseScoreDelta(customDelta) === null}
              >
                {t('master.teams.apply')}
              </Button>
            </form>
          </>
        )}

        {canReorder && (
          <>
            <Button
              variant="secondary"
              size="xs"
              disabled={isPending || index === 0}
              aria-label={t('master.teams.moveUpAria', { name: team.name })}
              onClick={() => onMove(index, -1)}
            >
              ↑
            </Button>
            <Button
              variant="secondary"
              size="xs"
              disabled={isPending || index === totalCount - 1}
              aria-label={t('master.teams.moveDownAria', { name: team.name })}
              onClick={() => onMove(index, 1)}
            >
              ↓
            </Button>
          </>
        )}

        {canRemove && (
          <Button
            variant="danger"
            size="xs"
            disabled={isPending}
            onClick={() => onRemove(team.id)}
          >
            {t('master.teams.remove')}
          </Button>
        )}
      </div>
    </li>
  )
}

export function TeamScorePanel({
  teams,
  currentTeamId,
  phase,
  mode,
  currentQuestion,
  isPending,
  error,
  onAddTeam,
  onRemoveTeam,
  onReorderTeams,
  onSetCurrentTurn,
  onAdjustScore,
}: TeamScorePanelProps) {
  const { t } = useTranslation()
  const [newTeamName, setNewTeamName] = useState('')

  const canAdd = phase !== 'FINISHED'
  const canRemove = phase === 'LOBBY'
  const canReorder = phase === 'LOBBY' && teams.length >= 2
  const canSetTurn = phase !== 'LOBBY' && phase !== 'FINISHED'
  const canScore = phase !== 'LOBBY' && phase !== 'FINISHED'
  const questionPoints = currentQuestion?.points ?? 1
  const questionId = currentQuestion?.id ?? null
  const isSolo = mode === 'SOLO'

  const orderedTeams = orderMasterTeamsForPhase(teams, phase)

  function handleAddSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = newTeamName.trim()
    if (!trimmed) {
      return
    }
    onAddTeam(trimmed, () => setNewTeamName(''))
  }

  function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= orderedTeams.length) {
      return
    }
    const ids = orderedTeams.map((t) => t.id)
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    onReorderTeams(ids)
  }

  function handleShuffle() {
    if (orderedTeams.length < 2) {
      return
    }
    onReorderTeams(shuffleIds(orderedTeams.map((t) => t.id)))
  }

  return (
    <section className="rounded-base border border-border bg-surface p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">
            {isSolo
              ? t('player.scoreboard.playersHeading')
              : t('player.scoreboard.teamsHeading')}{' '}
            ({teams.length})
          </h2>
          {phase !== 'FINISHED' && teams.length >= 2 && (
            <span className="text-xs text-text-muted">
              {t('master.teams.turnOrder')}
            </span>
          )}
        </div>
        {canReorder && (
          <Button
            variant="secondary"
            size="xs"
            disabled={isPending}
            onClick={handleShuffle}
          >
            {t('master.teams.shuffleOrder')}
          </Button>
        )}
      </div>

      {error && <ErrorAlert className="mb-3">{error.message}</ErrorAlert>}

      {canAdd && (
        <form onSubmit={handleAddSubmit} className="mb-4 flex gap-2">
          <input
            type="text"
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
            placeholder={
              isSolo
                ? t('master.teams.addPlayerPlaceholder')
                : t('master.teams.addTeamPlaceholder')
            }
            aria-label={
              isSolo
                ? t('master.teams.newPlayerAria')
                : t('master.teams.newTeamAria')
            }
            className="min-w-0 flex-1 rounded-base border border-border bg-surface px-3 py-1.5 text-sm text-text"
          />
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            disabled={isPending || newTeamName.trim().length === 0}
          >
            {isSolo
              ? t('master.teams.addPlayerButton')
              : t('master.teams.addTeamButton')}
          </Button>
        </form>
      )}

      {orderedTeams.length === 0 ? (
        <p className="text-sm text-text-muted">
          {isSolo
            ? t('player.scoreboard.noPlayersYet')
            : t('player.scoreboard.noTeamsYet')}
        </p>
      ) : (
        <ul className="flex list-none flex-col gap-2 p-0">
          {orderedTeams.map((team, index) => (
            <TeamScoreRow
              key={team.id}
              team={team}
              index={index}
              totalCount={orderedTeams.length}
              isActiveTurn={canSetTurn && team.id === currentTeamId}
              canRemove={canRemove}
              canReorder={canReorder}
              canSetTurn={canSetTurn}
              canScore={canScore}
              questionPoints={questionPoints}
              questionId={questionId}
              isPending={isPending}
              onRemove={onRemoveTeam}
              onMove={handleMove}
              onSetTurn={onSetCurrentTurn}
              onAdjustScore={onAdjustScore}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
