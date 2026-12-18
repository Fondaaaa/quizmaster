import type { BoardCategoryView, BoardTileView } from '../types'

export type BoardSlot =
  | { kind: 'tile'; tile: BoardTileView }
  | { kind: 'empty'; expectedPoints: number | null }

export function computeSlotCount(
  categories: BoardCategoryView[],
  pointScale: number[] = [],
): number {
  const maxTiles = categories.reduce(
    (max, cat) => Math.max(max, cat.tiles.length),
    0,
  )
  return Math.max(maxTiles, pointScale.length)
}

export function buildBoardSlots(
  tiles: BoardTileView[],
  slotCount: number,
  pointScale: number[] = [],
): BoardSlot[] {
  const slots: BoardSlot[] = []
  for (let i = 0; i < slotCount; i += 1) {
    const tile = tiles[i]
    if (tile) {
      slots.push({ kind: 'tile', tile })
    } else {
      slots.push({ kind: 'empty', expectedPoints: pointScale[i] ?? null })
    }
  }
  return slots
}
