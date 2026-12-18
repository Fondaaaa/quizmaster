import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BoardCategoryView } from '../types'
import { GameBoard } from './GameBoard'
import { buildBoardSlots, computeSlotCount } from './gameBoardSlots'

const sampleCategories: BoardCategoryView[] = [
  {
    id: 1,
    name: 'History',
    description: 'World events',
    tiles: [
      { questionId: 10, position: 0, points: 100, played: true },
      { questionId: 11, position: 1, points: 200, played: false },
    ],
  },
  {
    id: 2,
    name: 'Science',
    description: null,
    tiles: [{ questionId: 20, position: 0, points: 100, played: false }],
  },
]

describe('GameBoard helpers and rendering', () => {
  it('computes slot count from max tiles and pointScale', () => {
    expect(computeSlotCount(sampleCategories, [])).toBe(2)
    expect(computeSlotCount(sampleCategories, [100, 200, 300])).toBe(3)
    expect(computeSlotCount([], [100, 200])).toBe(2)
  })

  it('fills missing slots with expected pointScale placeholders', () => {
    const slots = buildBoardSlots(sampleCategories[1].tiles, 3, [100, 200, 300])
    expect(slots).toEqual([
      {
        kind: 'tile',
        tile: { questionId: 20, position: 0, points: 100, played: false },
      },
      { kind: 'empty', expectedPoints: 200 },
      { kind: 'empty', expectedPoints: 300 },
    ])
  })

  it('renders interactive buttons for unplayed tiles and disabled state for played/empty slots', () => {
    const html = renderToStaticMarkup(
      <GameBoard
        categories={sampleCategories}
        pointScale={[100, 200, 300]}
        onSelectTile={() => {}}
      />,
    )

    expect(html).toContain('History')
    expect(html).toContain('Science')
    expect(html).toContain('100 points (played)')
    expect(html).toContain('Empty slot')
    expect(html).toContain('>200</button>')
    expect(html).toContain('>300</div>')
  })

  it('renders read-only tiles without select buttons when onSelectTile is omitted', () => {
    const html = renderToStaticMarkup(
      <GameBoard
        categories={sampleCategories}
        orientation="rows"
        showLayoutToggle={false}
      />,
    )

    expect(html).not.toContain('<button')
    expect(html).toContain('History')
    expect(html).toContain('Science')
  })
})
