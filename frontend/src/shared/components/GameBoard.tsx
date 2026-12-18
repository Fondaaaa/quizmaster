import { useState } from 'react'
import type { BoardCategoryView } from '../types'
import {
  buildBoardSlots,
  computeSlotCount,
  type BoardSlot,
} from './gameBoardSlots'

export type BoardOrientation = 'columns' | 'rows'

export interface GameBoardProps {
  categories: BoardCategoryView[]
  pointScale?: number[]
  orientation?: BoardOrientation
  onOrientationChange?: (orientation: BoardOrientation) => void
  showLayoutToggle?: boolean
  onSelectTile?: (questionId: number) => void
  disabled?: boolean
}

interface TileCellProps {
  slot: BoardSlot
  onSelectTile?: (questionId: number) => void
  disabled: boolean
}

function TileCell({ slot, onSelectTile, disabled }: TileCellProps) {
  if (slot.kind === 'empty') {
    return (
      <div
        aria-label="Empty slot"
        className="flex min-h-14 items-center justify-center rounded-base border border-dashed border-border bg-surface-subtle/50 px-3 py-2 text-sm text-text-muted/60"
      >
        {slot.expectedPoints !== null ? `${slot.expectedPoints}` : '—'}
      </div>
    )
  }

  const { tile } = slot
  if (tile.played) {
    return (
      <div
        aria-label={`${tile.points} points (played)`}
        className="flex min-h-14 items-center justify-center rounded-base border border-border bg-surface-subtle px-3 py-2 text-base font-semibold text-text-muted/50 line-through"
      >
        {tile.points}
      </div>
    )
  }

  if (onSelectTile) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => onSelectTile(tile.questionId)}
        className="flex min-h-14 w-full cursor-pointer items-center justify-center rounded-base border border-accent/30 bg-accent/10 px-3 py-2 text-lg font-bold text-accent transition-colors hover:not-disabled:bg-accent hover:not-disabled:text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {tile.points}
      </button>
    )
  }

  return (
    <div className="flex min-h-14 items-center justify-center rounded-base border border-accent/30 bg-accent/10 px-3 py-2 text-lg font-bold text-accent">
      {tile.points}
    </div>
  )
}

export function GameBoard({
  categories,
  pointScale = [],
  orientation: controlledOrientation,
  onOrientationChange,
  showLayoutToggle = true,
  onSelectTile,
  disabled = false,
}: GameBoardProps) {
  const [internalOrientation, setInternalOrientation] =
    useState<BoardOrientation>('columns')
  const orientation = controlledOrientation ?? internalOrientation

  function setOrientation(next: BoardOrientation) {
    if (controlledOrientation === undefined) {
      setInternalOrientation(next)
    }
    onOrientationChange?.(next)
  }

  if (categories.length === 0) {
    return (
      <div className="rounded-base border border-border bg-surface p-6 text-center text-sm text-text-muted">
        No categories yet.
      </div>
    )
  }

  const slotCount = computeSlotCount(categories, pointScale)

  return (
    <div className="space-y-3">
      {showLayoutToggle && (
        <div className="flex justify-end">
          <div
            role="group"
            aria-label="Board layout"
            className="inline-flex rounded-base border border-border bg-surface p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setOrientation('columns')}
              className={
                orientation === 'columns'
                  ? 'cursor-pointer rounded-[6px] bg-accent px-2.5 py-1 font-semibold text-white'
                  : 'cursor-pointer rounded-[6px] px-2.5 py-1 font-medium text-text-muted hover:text-text'
              }
            >
              Columns
            </button>
            <button
              type="button"
              onClick={() => setOrientation('rows')}
              className={
                orientation === 'rows'
                  ? 'cursor-pointer rounded-[6px] bg-accent px-2.5 py-1 font-semibold text-white'
                  : 'cursor-pointer rounded-[6px] px-2.5 py-1 font-medium text-text-muted hover:text-text'
              }
            >
              Rows
            </button>
          </div>
        </div>
      )}

      {orientation === 'columns' ? (
        <div className="overflow-x-auto pb-1">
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
                  className="flex min-w-[140px] flex-1 flex-col gap-2 rounded-base border border-border bg-surface p-3"
                >
                  <div className="border-b border-border pb-2 text-center">
                    <div className="text-sm font-semibold text-text">
                      {category.name}
                    </div>
                    {category.description && (
                      <div className="mt-0.5 truncate text-xs text-text-muted">
                        {category.description}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    {slots.map((slot, index) => (
                      <TileCell
                        key={
                          slot.kind === 'tile'
                            ? slot.tile.questionId
                            : `empty-${category.id}-${index}`
                        }
                        slot={slot}
                        onSelectTile={onSelectTile}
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
                className="flex flex-col gap-2 rounded-base border border-border bg-surface p-3 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="shrink-0 sm:w-44">
                  <div className="text-sm font-semibold text-text">
                    {category.name}
                  </div>
                  {category.description && (
                    <div className="mt-0.5 truncate text-xs text-text-muted">
                      {category.description}
                    </div>
                  )}
                </div>
                <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                  {slots.map((slot, index) => (
                    <TileCell
                      key={
                        slot.kind === 'tile'
                          ? slot.tile.questionId
                          : `empty-${category.id}-${index}`
                      }
                      slot={slot}
                      onSelectTile={onSelectTile}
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
