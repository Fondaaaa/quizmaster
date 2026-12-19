import type { BoardTileView } from '../types'

export type BoardOrientation = 'columns' | 'rows'

export function getDefaultOrientation(): BoardOrientation {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 639px)').matches
  ) {
    return 'rows'
  }
  return 'columns'
}

export function formatTriesBadge(tile: BoardTileView): string | null {
  if (tile.tries <= 0) {
    return null
  }
  if (tile.maxTries !== null) {
    return `${tile.tries}/${tile.maxTries}`
  }
  return tile.tries === 1 ? '1 try' : `${tile.tries} tries`
}
