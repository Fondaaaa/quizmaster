import { Link, useParams } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { GameBoard } from '../shared/components/GameBoard'
import { QuestionHistoryStrip } from '../shared/components/QuestionHistoryStrip'
import { QuestionViewHost } from '../shared/components/QuestionViewHost'
import {
  findBoardTile,
  findBoardTileWithCategory,
} from '../shared/components/gameBoard.util'
import { isForbiddenError } from '../shared/error.util'
import { getConnectionLabel, getPhaseLabel } from '../shared/gameDisplay.util'
import { useGameState } from '../shared/hooks/useGameState'
import { parsePositiveIntId } from '../shared/route.util'
import type { ScoreAdjustmentRequest, TeamColor } from '../shared/types'
import type { ConnectionStatus } from '../shared/ws'
import { GameFlowControls } from './GameFlowControls'
import { MasterQuestionPreview } from './MasterQuestionPreview'
import { QuestionOutcomeBar } from './QuestionOutcomeBar'
import { TeamScorePanel } from './TeamScorePanel'
import {
  useAddTeam,
  useAdjustScore,
  useFinishGame,
  useLockGame,
  useRemoveTeam,
  useReorderTeams,
  useReturnToBoard,
  useRevealGame,
  useSelectQuestion,
  useSetCurrentTurn,
  useStartGame,
  useUpdateTeamColor,
} from './hooks/useGameMutations'
import { useMasterGameQuestions } from './hooks/useMasterGameQuestions'
import { getNextTeamId } from './teamScorePanel.util'

const BACK_LINK_CLASSES =
  'mb-3 inline-block text-sm no-underline hover:underline'

const CONNECTION_BADGE_CLASSES: Record<ConnectionStatus, string> = {
  connecting: 'bg-surface-subtle text-text-muted',
  connected: 'bg-success-bg text-success',
  reconnecting: 'bg-danger-bg text-danger',
  disconnected: 'bg-danger-bg text-danger',
}

export function GameControlPage() {
  const { t } = useTranslation()
  const { gameId } = useParams({ from: '/master/games/$gameId' })
  const numericId = parsePositiveIntId(gameId)

  if (numericId === null) {
    return (
      <section>
        <Link to="/master/games" className={BACK_LINK_CLASSES}>
          {t('master.gameControl.backToGames')}
        </Link>
        <ErrorAlert>
          {t('master.gameControl.invalidGameId', { gameId })}
        </ErrorAlert>
      </section>
    )
  }

  return <GameControlContent gameId={numericId} />
}

function GameControlContent({ gameId }: { gameId: number }) {
  const { t } = useTranslation()
  const [previewQuestionId, setPreviewQuestionId] = useState<number | null>(
    null,
  )
  const { snapshot, isLoading, error, connectionStatus } = useGameState(
    gameId,
    'master',
  )
  const questionsQuery = useMasterGameQuestions(gameId)

  const startMutation = useStartGame(gameId)
  const selectMutation = useSelectQuestion(gameId)
  const lockMutation = useLockGame(gameId)
  const revealMutation = useRevealGame(gameId)
  const returnToBoardMutation = useReturnToBoard(gameId)
  const finishMutation = useFinishGame(gameId)
  const addTeamMutation = useAddTeam(gameId)
  const updateTeamColorMutation = useUpdateTeamColor(gameId)
  const removeTeamMutation = useRemoveTeam(gameId)
  const reorderTeamsMutation = useReorderTeams(gameId)
  const setTurnMutation = useSetCurrentTurn(gameId)
  const adjustScoreMutation = useAdjustScore(gameId)

  function resetFlowErrors() {
    startMutation.reset()
    selectMutation.reset()
    lockMutation.reset()
    revealMutation.reset()
    returnToBoardMutation.reset()
    setTurnMutation.reset()
    finishMutation.reset()
  }

  function resetTeamErrors() {
    addTeamMutation.reset()
    updateTeamColorMutation.reset()
    removeTeamMutation.reset()
    reorderTeamsMutation.reset()
    setTurnMutation.reset()
    adjustScoreMutation.reset()
  }

  if (isLoading) {
    return (
      <section>
        <Link to="/master/games" className={BACK_LINK_CLASSES}>
          {t('master.gameControl.backToGames')}
        </Link>
        <div className="rounded-base border border-border bg-surface p-6 text-center text-text-muted">
          {t('master.gameControl.loadingGame')}
        </div>
      </section>
    )
  }

  if (error) {
    if (isForbiddenError(error)) {
      return (
        <section>
          <Link to="/master/games" className={BACK_LINK_CLASSES}>
            {t('master.gameControl.backToGames')}
          </Link>
          <ErrorAlert>
            <strong>{t('master.common.forbiddenTitle')}</strong>{' '}
            {t('master.common.forbiddenBody')}
          </ErrorAlert>
        </section>
      )
    }

    return (
      <section>
        <Link to="/master/games" className={BACK_LINK_CLASSES}>
          {t('master.gameControl.backToGames')}
        </Link>
        <ErrorAlert>
          {t('master.gameControl.loadGameFailed', { message: error.message })}
        </ErrorAlert>
      </section>
    )
  }

  if (!snapshot) {
    return null
  }

  const flowPending =
    startMutation.isPending ||
    selectMutation.isPending ||
    lockMutation.isPending ||
    revealMutation.isPending ||
    returnToBoardMutation.isPending ||
    setTurnMutation.isPending ||
    finishMutation.isPending

  const flowError =
    startMutation.error ??
    selectMutation.error ??
    lockMutation.error ??
    revealMutation.error ??
    returnToBoardMutation.error ??
    setTurnMutation.error ??
    finishMutation.error

  const teamPending =
    addTeamMutation.isPending ||
    updateTeamColorMutation.isPending ||
    removeTeamMutation.isPending ||
    reorderTeamsMutation.isPending ||
    setTurnMutation.isPending ||
    adjustScoreMutation.isPending

  const teamError =
    addTeamMutation.error ??
    updateTeamColorMutation.error ??
    removeTeamMutation.error ??
    reorderTeamsMutation.error ??
    setTurnMutation.error ??
    adjustScoreMutation.error

  function handleAddTeam(name: string, color: TeamColor, onSuccess: () => void) {
    resetTeamErrors()
    addTeamMutation.mutate({ name, color }, { onSuccess })
  }

  function handleUpdateTeamColor(teamId: number, color: TeamColor) {
    resetTeamErrors()
    updateTeamColorMutation.mutate({ teamId, color })
  }

  function handleRemoveTeam(teamId: number) {
    resetTeamErrors()
    removeTeamMutation.mutate(teamId)
  }

  function handleReorderTeams(teamIds: number[]) {
    resetTeamErrors()
    reorderTeamsMutation.mutate({ teamIds })
  }

  function handleSetCurrentTurn(teamId: number) {
    resetTeamErrors()
    setTurnMutation.mutate({ teamId })
  }

  function handleNextTurn() {
    if (!snapshot) {
      return
    }
    const nextId = getNextTeamId(snapshot.teams, snapshot.currentTeamId)
    if (nextId !== null) {
      resetFlowErrors()
      setTurnMutation.mutate({ teamId: nextId })
    }
  }

  function handleAdjustScore(request: ScoreAdjustmentRequest) {
    resetTeamErrors()
    adjustScoreMutation.mutate(request)
  }

  const activeTeam =
    snapshot.currentTeamId !== null
      ? (snapshot.teams.find((t) => t.id === snapshot.currentTeamId) ?? null)
      : null

  const previewMatch =
    snapshot.phase === 'BOARD'
      ? findBoardTileWithCategory(snapshot.board, previewQuestionId)
      : null
  const activeTile = findBoardTile(snapshot.board, snapshot.currentQuestionId)

  return (
    <section className="flex flex-col gap-5">
      <div>
        <Link to="/master/games" className={BACK_LINK_CLASSES}>
          {t('master.gameControl.backToGames')}
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{snapshot.quizName}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-text-muted">
              <span className="inline-block rounded bg-surface-subtle px-2 py-0.5 font-semibold text-text">
                {getPhaseLabel(snapshot.phase, t)}
              </span>
              {snapshot.currentCategoryName && (
                <span className="inline-block rounded bg-accent/10 px-2 py-0.5 font-semibold text-accent">
                  {snapshot.currentCategoryName}
                </span>
              )}
              {snapshot.phase !== 'LOBBY' && (
                <span>
                  {t('master.gameControl.playedRatio', {
                    played: snapshot.playedCount,
                    total: snapshot.questionCount,
                  })}
                </span>
              )}
              <span>{t(`common.gameMode.${snapshot.mode}`)}</span>
            </div>
          </div>

          <span
            className={`inline-block rounded px-2.5 py-1 text-xs font-semibold ${CONNECTION_BADGE_CLASSES[connectionStatus]}`}
          >
            {getConnectionLabel(connectionStatus, t)}
          </span>
        </div>
      </div>

      <GameFlowControls
        snapshot={snapshot}
        isPending={flowPending}
        error={flowError}
        onStart={() => {
          resetFlowErrors()
          startMutation.mutate()
        }}
        onLock={() => {
          resetFlowErrors()
          lockMutation.mutate()
        }}
        onReturnToBoard={(body) => {
          resetFlowErrors()
          returnToBoardMutation.mutate(body)
        }}
        onNextTurn={handleNextTurn}
        onFinish={() => {
          resetFlowErrors()
          finishMutation.mutate()
        }}
      />

      {snapshot.phase === 'BOARD' ? (
        previewMatch ? (
          <MasterQuestionPreview
            categoryName={previewMatch.categoryName}
            tile={previewMatch.tile}
            teams={snapshot.teams}
            question={
              questionsQuery.data?.get(previewMatch.tile.questionId) ?? null
            }
            isLoading={questionsQuery.isLoading}
            error={questionsQuery.error}
            isActivating={flowPending}
            onBack={() => setPreviewQuestionId(null)}
            onSetActive={(questionId) => {
              resetFlowErrors()
              selectMutation.mutate(
                { questionId },
                { onSuccess: () => setPreviewQuestionId(null) },
              )
            }}
          />
        ) : (
          <div className="rounded-base border border-border bg-surface p-5">
            <GameBoard
              categories={snapshot.board}
              pointScale={snapshot.pointScale}
              teams={snapshot.teams}
              activeQuestionId={snapshot.currentQuestionId}
              disabled={flowPending}
              onSelectAnyTile={(questionId) => setPreviewQuestionId(questionId)}
            />
          </div>
        )
      ) : snapshot.currentQuestion ? (
        <div className="flex flex-col gap-3">
          <QuestionHistoryStrip
            attempts={activeTile?.attempts}
            teams={snapshot.teams}
          />
          <QuestionViewHost
            question={snapshot.currentQuestion}
            phase={snapshot.phase}
            role="master"
          />
        </div>
      ) : (
        <div className="rounded-base border border-border bg-surface p-6 text-center text-sm text-text-muted">
          {snapshot.phase === 'LOBBY'
            ? t('master.gameControl.lobbyHint')
            : t('master.gameControl.finishedHint')}
        </div>
      )}

      {(snapshot.phase === 'QUESTION_OPEN' || snapshot.phase === 'LOCKED') && (
        <QuestionOutcomeBar
          disabled={flowPending}
          activeTeamName={activeTeam?.name ?? null}
          activeTeamColor={activeTeam?.color ?? null}
          questionPoints={snapshot.currentQuestion?.points ?? null}
          hasMultipleTeams={snapshot.teams.length >= 2}
          onCorrect={() => {
            resetFlowErrors()
            revealMutation.mutate()
          }}
          onWrong={() => {
            resetFlowErrors()
            returnToBoardMutation.mutate({ recordTry: true })
          }}
        />
      )}

      <TeamScorePanel
        teams={snapshot.teams}
        currentTeamId={snapshot.currentTeamId}
        phase={snapshot.phase}
        mode={snapshot.mode}
        currentQuestion={snapshot.currentQuestion}
        isPending={teamPending}
        error={teamError}
        onAddTeam={handleAddTeam}
        onUpdateTeamColor={handleUpdateTeamColor}
        onRemoveTeam={handleRemoveTeam}
        onReorderTeams={handleReorderTeams}
        onSetCurrentTurn={handleSetCurrentTurn}
        onAdjustScore={handleAdjustScore}
      />
    </section>
  )
}
