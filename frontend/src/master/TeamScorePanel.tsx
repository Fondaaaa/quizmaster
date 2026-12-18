import { useState, type FormEvent } from 'react'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import type {
  GameMode,
  GamePhase,
  QuestionView,
  ScoreAdjustmentRequest,
  TeamState,
} from '../shared/types'

interface TeamScorePanelProps {
  teams: TeamState[]
  phase: GamePhase
  mode: GameMode
  currentQuestion: QuestionView | null
  isPending: boolean
  error: Error | null
  onAddTeam: (name: string, onSuccess: () => void) => void
  onRemoveTeam: (teamId: number) => void
  onAdjustScore: (request: ScoreAdjustmentRequest) => void
}

interface TeamScoreRowProps {
  team: TeamState
  canRemove: boolean
  canScore: boolean
  questionPoints: number
  questionId: number | null
  isPending: boolean
  onRemove: (teamId: number) => void
  onAdjustScore: (request: ScoreAdjustmentRequest) => void
}

function parseDelta(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    return null
  }
  const value = Number(trimmed)
  if (!Number.isInteger(value) || value === 0) {
    return null
  }
  return value
}

function TeamScoreRow({
  team,
  canRemove,
  canScore,
  questionPoints,
  questionId,
  isPending,
  onRemove,
  onAdjustScore,
}: TeamScoreRowProps) {
  const [customDelta, setCustomDelta] = useState('')

  function handleCustomSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const delta = parseDelta(customDelta)
    if (delta === null) {
      return
    }
    onAdjustScore({ teamId: team.id, delta, questionId })
    setCustomDelta('')
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-base border border-border bg-bg px-3.5 py-2.5">
      <div className="flex min-w-0 items-baseline gap-3">
        <span className="truncate font-medium text-text">{team.name}</span>
        <span className="shrink-0 text-sm font-semibold tabular-nums text-accent">
          {team.score} {team.score === 1 ? 'pt' : 'pts'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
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
                placeholder="±pts"
                aria-label={`Custom score adjustment for ${team.name}`}
                className="w-16 rounded-base border border-border bg-surface px-2 py-1 text-xs text-text"
              />
              <Button
                type="submit"
                variant="secondary"
                size="xs"
                disabled={isPending || parseDelta(customDelta) === null}
              >
                Apply
              </Button>
            </form>
          </>
        )}

        {canRemove && (
          <Button
            variant="danger"
            size="xs"
            disabled={isPending}
            onClick={() => onRemove(team.id)}
          >
            Remove
          </Button>
        )}
      </div>
    </li>
  )
}

export function TeamScorePanel({
  teams,
  phase,
  mode,
  currentQuestion,
  isPending,
  error,
  onAddTeam,
  onRemoveTeam,
  onAdjustScore,
}: TeamScorePanelProps) {
  const [newTeamName, setNewTeamName] = useState('')

  const canAdd = phase !== 'FINISHED'
  const canRemove = phase === 'LOBBY'
  const canScore = phase !== 'LOBBY' && phase !== 'FINISHED'
  const questionPoints = currentQuestion?.points ?? 1
  const questionId = currentQuestion?.id ?? null
  const label = mode === 'SOLO' ? 'Player' : 'Team'

  const orderedTeams =
    phase === 'LOBBY'
      ? teams
      : [...teams].sort((a, b) => b.score - a.score || a.id - b.id)

  function handleAddSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = newTeamName.trim()
    if (!trimmed) {
      return
    }
    onAddTeam(trimmed, () => setNewTeamName(''))
  }

  return (
    <section className="rounded-base border border-border bg-surface p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {mode === 'SOLO' ? 'Players' : 'Teams'} ({teams.length})
        </h2>
      </div>

      {error && <ErrorAlert className="mb-3">{error.message}</ErrorAlert>}

      {canAdd && (
        <form onSubmit={handleAddSubmit} className="mb-4 flex gap-2">
          <input
            type="text"
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
            placeholder={`Add ${label.toLowerCase()}...`}
            aria-label={`New ${label.toLowerCase()} name`}
            className="min-w-0 flex-1 rounded-base border border-border bg-surface px-3 py-1.5 text-sm text-text"
          />
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            disabled={isPending || newTeamName.trim().length === 0}
          >
            Add {label}
          </Button>
        </form>
      )}

      {orderedTeams.length === 0 ? (
        <p className="text-sm text-text-muted">
          No {mode === 'SOLO' ? 'players' : 'teams'} yet.
        </p>
      ) : (
        <ul className="flex list-none flex-col gap-2 p-0">
          {orderedTeams.map((team) => (
            <TeamScoreRow
              key={team.id}
              team={team}
              canRemove={canRemove}
              canScore={canScore}
              questionPoints={questionPoints}
              questionId={questionId}
              isPending={isPending}
              onRemove={onRemoveTeam}
              onAdjustScore={onAdjustScore}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
