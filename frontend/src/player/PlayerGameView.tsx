import { useState, type ReactNode } from 'react'
import { GameBoard } from '../shared/components/GameBoard'
import { computeSlotCount } from '../shared/components/gameBoardSlots'
import { useTranslation } from 'react-i18next'
import { getConnectionLabel } from '../shared/gameDisplay.util'
import { getTeamColorClasses } from '../shared/teamColors'
import type { GameSnapshot } from '../shared/types'
import type { ConnectionStatus } from '../shared/ws'
import { FetchedPlayerQuestionDetail } from './FetchedPlayerQuestionDetail'
import { LiveQuestionBar } from './LiveQuestionBar'
import {
  CONNECTION_DOT_CLASSES,
  findTileInfo,
  initialTabForPhase,
  isLiveQuestionPhase,
  resolvePlayerViewTransition,
  type PlayerTab,
  type SnapshotCursor,
} from './playerGame.util'
import { PlayerMobileCategoryList } from './PlayerMobileCategoryList'
import { PlayerMobileCategoryQuestions } from './PlayerMobileCategoryQuestions'
import { PlayerQuestionDetailView } from './PlayerQuestionDetailView'
import { PlayerScoreboard } from './PlayerScoreboard'

export interface PlayerGameViewProps {
  snapshot: GameSnapshot
  connectionStatus: ConnectionStatus
  backLink?: ReactNode
}

export function PlayerGameView({
  snapshot,
  connectionStatus,
  backLink,
}: PlayerGameViewProps) {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<PlayerTab>(() =>
    initialTabForPhase(snapshot.phase),
  )
  const [viewedQuestionId, setViewedQuestionId] = useState<number | null>(() =>
    isLiveQuestionPhase(snapshot.phase) ? snapshot.currentQuestionId : null,
  )
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null,
  )
  const [prevCursor, setPrevCursor] = useState<SnapshotCursor>({
    phase: snapshot.phase,
    currentQuestionId: snapshot.currentQuestionId,
  })

  if (
    prevCursor.phase !== snapshot.phase ||
    prevCursor.currentQuestionId !== snapshot.currentQuestionId
  ) {
    const nextView = resolvePlayerViewTransition(
      prevCursor,
      {
        phase: snapshot.phase,
        currentQuestionId: snapshot.currentQuestionId,
      },
      { tab: activeTab, viewedQuestionId },
    )
    setPrevCursor({
      phase: snapshot.phase,
      currentQuestionId: snapshot.currentQuestionId,
    })
    if (nextView.tab !== activeTab) {
      setActiveTab(nextView.tab)
    }
    if (nextView.viewedQuestionId !== viewedQuestionId) {
      setViewedQuestionId(nextView.viewedQuestionId)
    }
  }

  const hasLiveQuestion =
    isLiveQuestionPhase(snapshot.phase) &&
    snapshot.currentQuestionId !== null &&
    snapshot.currentQuestion !== null

  const isViewingLiveQuestion =
    hasLiveQuestion && viewedQuestionId === snapshot.currentQuestionId

  const showLiveBar = hasLiveQuestion && !isViewingLiveQuestion

  const liveTileInfo = findTileInfo(snapshot.board, snapshot.currentQuestionId)
  const currentTeam =
    snapshot.currentTeamId !== null
      ? (snapshot.teams.find((team) => team.id === snapshot.currentTeamId) ??
        null)
      : null
  const showTurnBanner =
    snapshot.phase !== 'LOBBY' &&
    snapshot.phase !== 'FINISHED' &&
    currentTeam !== null
  const selectedCategory =
    selectedCategoryId !== null
      ? (snapshot.board.find((cat) => cat.id === selectedCategoryId) ?? null)
      : null
  const slotCount = computeSlotCount(snapshot.board, snapshot.pointScale)

  function handleSelectTab(tab: PlayerTab) {
    setActiveTab(tab)
    setViewedQuestionId(null)
    if (tab === 'board') {
      setSelectedCategoryId(null)
    }
  }

  function handleOpenTile(questionId: number) {
    setActiveTab('board')
    setViewedQuestionId(questionId)
  }

  function handleJumpToLive() {
    if (snapshot.currentQuestionId !== null) {
      setActiveTab('board')
      setViewedQuestionId(snapshot.currentQuestionId)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-border bg-surface-elevated px-3.5 py-2.5 shadow-[0_4px_0_var(--color-border-lip)] sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          {backLink}
          <h1 className="truncate font-display text-lg font-extrabold tracking-tight sm:text-xl">
            {snapshot.quizName}
          </h1>
        </div>

        <span
          title={getConnectionLabel(connectionStatus, t)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-subtle px-2.5 py-1 font-mono text-[11px] font-bold text-text-muted"
        >
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 rounded-full ${CONNECTION_DOT_CLASSES[connectionStatus]}`}
          />
          <span>{getConnectionLabel(connectionStatus, t)}</span>
        </span>
      </div>

      {snapshot.phase === 'LOBBY' ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border-2 border-border bg-surface-elevated p-6 text-center text-sm font-semibold text-text-muted shadow-[0_5px_0_var(--color-border-lip)]">
            {t('player.gameView.waitingForHost')}
          </div>
          <PlayerScoreboard
            teams={snapshot.teams}
            currentTeamId={snapshot.currentTeamId}
            phase={snapshot.phase}
            mode={snapshot.mode}
          />
        </div>
      ) : (
        <>
          <div
            role="tablist"
            aria-label={t('player.gameView.viewsTablistLabel')}
            className="grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-border bg-surface-subtle p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'board'}
              onClick={() => handleSelectTab('board')}
              className={
                activeTab === 'board'
                  ? 'flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-topbar px-3 py-2 text-sm font-extrabold text-white shadow-[0_2px_0_var(--color-topbar-lip)] transition-colors'
                  : 'flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-text-muted transition-colors hover:text-text'
              }
            >
              <span>{t('player.gameView.boardTab')}</span>
              <span
                className={
                  activeTab === 'board'
                    ? 'rounded-full bg-white/20 px-2 py-0.5 font-mono text-[11px] font-bold text-white'
                    : 'rounded-full bg-surface px-2 py-0.5 font-mono text-[11px] font-bold text-text-muted'
                }
              >
                {snapshot.playedCount}/{snapshot.questionCount}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'scores'}
              onClick={() => handleSelectTab('scores')}
              className={
                activeTab === 'scores'
                  ? 'flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-topbar px-3 py-2 text-sm font-extrabold text-white shadow-[0_2px_0_var(--color-topbar-lip)] transition-colors'
                  : 'flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-text-muted transition-colors hover:text-text'
              }
            >
              <span>{t('player.gameView.scoresTab')}</span>
              <span
                className={
                  activeTab === 'scores'
                    ? 'rounded-full bg-white/20 px-2 py-0.5 font-mono text-[11px] font-bold text-white'
                    : 'rounded-full bg-surface px-2 py-0.5 font-mono text-[11px] font-bold text-text-muted'
                }
              >
                {snapshot.teams.length}
              </span>
            </button>
          </div>

          {showTurnBanner && currentTeam && (
            <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-accent/40 bg-accent/10 px-3.5 py-2 text-sm">
              <span className="font-mono text-xs font-bold uppercase tracking-wide text-text-muted">
                {t('player.gameView.currentTurn')}
              </span>
              <span className="flex min-w-0 items-center gap-2 font-display font-extrabold text-accent">
                <span
                  aria-hidden="true"
                  className={`h-3 w-3 shrink-0 rounded-full ${getTeamColorClasses(currentTeam.color).dot}`}
                />
                <span className="truncate">{currentTeam.name}</span>
              </span>
            </div>
          )}

          {showLiveBar && snapshot.currentQuestion && (
            <LiveQuestionBar
              categoryName={snapshot.currentCategoryName}
              points={snapshot.currentQuestion.points}
              onJumpToLive={handleJumpToLive}
            />
          )}

          {snapshot.phase === 'FINISHED' && activeTab === 'scores' && (
            <div className="rounded-xl border-2 border-category-border bg-leader-bg px-4 py-2.5 text-center text-sm font-extrabold text-text">
              {t('player.gameView.gameFinishedBanner')}
            </div>
          )}

          {viewedQuestionId !== null ? (
            isViewingLiveQuestion && snapshot.currentQuestion ? (
              <PlayerQuestionDetailView
                categoryName={
                  snapshot.currentCategoryName ??
                  liveTileInfo?.categoryName ??
                  null
                }
                question={snapshot.currentQuestion}
                phase={snapshot.phase}
                tries={liveTileInfo?.tile.tries ?? 0}
                maxTries={liveTileInfo?.tile.maxTries ?? null}
                isLocked={snapshot.phase === 'LOCKED'}
                attempts={liveTileInfo?.tile.attempts}
                teams={snapshot.teams}
                onBack={() => setViewedQuestionId(null)}
              />
            ) : (
              <FetchedPlayerQuestionDetail
                gameId={snapshot.id}
                questionId={viewedQuestionId}
                seq={snapshot.seq}
                teams={snapshot.teams}
                onBack={() => setViewedQuestionId(null)}
              />
            )
          ) : activeTab === 'board' ? (
            <>
              <div className="sm:hidden">
                {selectedCategory ? (
                  <PlayerMobileCategoryQuestions
                    category={selectedCategory}
                    slotCount={slotCount}
                    pointScale={snapshot.pointScale}
                    teams={snapshot.teams}
                    activeQuestionId={
                      hasLiveQuestion ? snapshot.currentQuestionId : null
                    }
                    onBack={() => setSelectedCategoryId(null)}
                    onSelectOpenedTile={handleOpenTile}
                  />
                ) : (
                  <PlayerMobileCategoryList
                    categories={snapshot.board}
                    activeQuestionId={
                      hasLiveQuestion ? snapshot.currentQuestionId : null
                    }
                    onSelectCategory={setSelectedCategoryId}
                  />
                )}
              </div>
              <div className="hidden rounded-2xl border-2 border-border bg-surface p-3 shadow-[0_5px_0_var(--color-border-lip)] sm:block sm:p-5">
                <GameBoard
                  categories={snapshot.board}
                  pointScale={snapshot.pointScale}
                  teams={snapshot.teams}
                  activeQuestionId={
                    hasLiveQuestion ? snapshot.currentQuestionId : null
                  }
                  onSelectOpenedTile={handleOpenTile}
                />
              </div>
            </>
          ) : (
            <PlayerScoreboard
              teams={snapshot.teams}
              currentTeamId={snapshot.currentTeamId}
              phase={snapshot.phase}
              mode={snapshot.mode}
            />
          )}
        </>
      )}
    </div>
  )
}
