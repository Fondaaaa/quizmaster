import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { buildTeamMap } from '../teamColors'
import type { BoardCategoryView, TeamState } from '../types'
import {
  getDefaultOrientation,
  type BoardOrientation,
} from './gameBoard.util'
import { buildBoardSlots, computeSlotCount } from './gameBoardSlots'
import { TileCell } from './TileCell'

export type { BoardOrientation }

export interface GameBoardProps {
  categories: BoardCategoryView[]
  pointScale?: number[]
  teams?: TeamState[]
  orientation?: BoardOrientation
  onOrientationChange?: (orientation: BoardOrientation) => void
  showLayoutToggle?: boolean
  onSelectTile?: (questionId: number) => void
  onSelectOpenedTile?: (questionId: number) => void
  onSelectAnyTile?: (questionId: number) => void
  activeQuestionId?: number | null
  disabled?: boolean
}

export function GameBoard({
  categories,
  pointScale = [],
  teams = [],
  orientation: controlledOrientation,
  onOrientationChange,
  showLayoutToggle = true,
  onSelectTile,
  onSelectOpenedTile,
  onSelectAnyTile,
  activeQuestionId = null,
  disabled = false,
}: GameBoardProps) {
  const { t } = useTranslation()
  const [internalOrientation, setInternalOrientation] =
    useState<BoardOrientation>(getDefaultOrientation)
  const orientation = controlledOrientation ?? internalOrientation

  function setOrientation(next: BoardOrientation) {
    if (controlledOrientation === undefined) {
      setInternalOrientation(next)
    }
    onOrientationChange?.(next)
  }

  if (categories.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-border bg-surface p-6 text-center text-sm text-text-muted">
        {t('board.noCategories')}
      </div>
    )
  }

  const slotCount = computeSlotCount(categories, pointScale)
  const teamsById = buildTeamMap(teams)

  return (
    <div className="space-y-3">
      {showLayoutToggle && (
        <div className="flex justify-end">
          <div
            role="group"
            aria-label={t('board.layoutGroupLabel')}
            className="inline-flex rounded-xl border-2 border-border bg-surface-subtle p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setOrientation('columns')}
              className={
                orientation === 'columns'
                  ? 'cursor-pointer rounded-lg bg-topbar px-2.5 py-1 font-bold text-white'
                  : 'cursor-pointer rounded-lg px-2.5 py-1 font-semibold text-text-muted hover:text-text'
              }
            >
              {t('board.columns')}
            </button>
            <button
              type="button"
              onClick={() => setOrientation('rows')}
              className={
                orientation === 'rows'
                  ? 'cursor-pointer rounded-lg bg-topbar px-2.5 py-1 font-bold text-white'
                  : 'cursor-pointer rounded-lg px-2.5 py-1 font-semibold text-text-muted hover:text-text'
              }
            >
              {t('board.rows')}
            </button>
          </div>
        </div>
      )}

      {orientation === 'columns' ? (
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-full gap-3">
            {categories.map((category) => {
              const slots = buildBoardSlots(
                category.tiles,
                slotCount,
                pointScale,
              )
              return (
                <div
                  key={category.id}
                  className="flex min-w-[144px] flex-1 flex-col gap-2.5"
                >
                  <div className="rounded-xl border-2 border-category-border bg-category px-2.5 py-2.5 text-center text-category-text shadow-[0_3px_0_var(--color-category-lip)]">
                    <div className="font-display text-sm font-extrabold tracking-tight">
                      {category.name}
                    </div>
                    {category.description && (
                      <div className="mt-0.5 truncate text-xs font-semibold opacity-80">
                        {category.description}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2.5">
                    {slots.map((slot, index) => (
                      <TileCell
                        key={
                          slot.kind === 'tile'
                            ? slot.tile.questionId
                            : `empty-${category.id}-${index}`
                        }
                        slot={slot}
                        teamsById={teamsById}
                        onSelectTile={onSelectTile}
                        onSelectOpenedTile={onSelectOpenedTile}
                        onSelectAnyTile={onSelectAnyTile}
                        activeQuestionId={activeQuestionId}
                        disabled={disabled}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {categories.map((category) => {
            const slots = buildBoardSlots(category.tiles, slotCount, pointScale)
            return (
              <div
                key={category.id}
                className="flex flex-col gap-2.5 rounded-2xl border-2 border-border bg-surface-elevated p-3 shadow-[0_4px_0_var(--color-border-lip)] sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="shrink-0 rounded-xl border-2 border-category-border bg-category px-3 py-2 text-category-text shadow-[0_3px_0_var(--color-category-lip)] sm:w-44">
                  <div className="font-display text-sm font-extrabold tracking-tight">
                    {category.name}
                  </div>
                  {category.description && (
                    <div className="mt-0.5 truncate text-xs font-semibold opacity-80">
                      {category.description}
                    </div>
                  )}
                </div>
                <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
                  {slots.map((slot, index) => (
                    <TileCell
                      key={
                        slot.kind === 'tile'
                          ? slot.tile.questionId
                          : `empty-${category.id}-${index}`
                      }
                      slot={slot}
                      teamsById={teamsById}
                      onSelectTile={onSelectTile}
                      onSelectOpenedTile={onSelectOpenedTile}
                      onSelectAnyTile={onSelectAnyTile}
                      activeQuestionId={activeQuestionId}
                      disabled={disabled}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
