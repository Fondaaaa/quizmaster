import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BoardCategoryView, BoardTileView } from '../types'
import { GameBoard } from './GameBoard'
import { buildBoardSlots, computeSlotCount } from './gameBoardSlots'

function makeTile(
  overrides: Partial<BoardTileView> & {
    questionId: number
    position: number
    points: number
  },
): BoardTileView {
  return {
    opened: false,
    played: false,
    revealed: false,
    tries: 0,
    maxTries: null,
    locked: false,
    unlockCondition: null,
    ...overrides,
  }
}

const sampleCategories: BoardCategoryView[] = [
  {
    id: 1,
    name: 'History',
    description: 'World events',
    tiles: [
      makeTile({
        questionId: 10,
        position: 0,
        points: 100,
        opened: true,
        played: true,
        revealed: true,
      }),
      makeTile({ questionId: 11, position: 1, points: 200 }),
    ],
  },
  {
    id: 2,
    name: 'Science',
    description: null,
    tiles: [makeTile({ questionId: 20, position: 0, points: 100 })],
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
        tile: sampleCategories[1].tiles[0],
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
    expect(html).toContain('>200</span></button>')
    expect(html).toContain('>300</div>')
  })

  it('renders read-only tiles without select buttons when callbacks are omitted', () => {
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

  it('renders locked hints, live badge, tries badge, and clickable opened tiles for players', () => {
    const categories: BoardCategoryView[] = [
      {
        id: 1,
        name: 'Trivia',
        description: null,
        tiles: [
          makeTile({
            questionId: 1,
            position: 0,
            points: 100,
            opened: true,
            played: true,
            revealed: true,
          }),
          makeTile({
            questionId: 2,
            position: 1,
            points: 200,
            opened: true,
            tries: 1,
            maxTries: 3,
          }),
          makeTile({
            questionId: 3,
            position: 2,
            points: 300,
            opened: true,
          }),
          makeTile({
            questionId: 4,
            position: 3,
            points: 400,
            locked: true,
            unlockCondition: { kind: 'TOTAL_SCORE', threshold: 500 },
          }),
        ],
      },
    ]

    const html = renderToStaticMarkup(
      <GameBoard
        categories={categories}
        orientation="rows"
        showLayoutToggle={false}
        activeQuestionId={3}
        onSelectOpenedTile={() => {}}
      />,
    )

    expect(html).toContain('100 points (played)')
    expect(html).toContain('1/3')
    expect(html).toContain('300 points (live)')
    expect(html).toContain('Live')
    expect(html).toContain('400 points (locked: 500 total pts)')
    expect(html).toContain('500 total pts')
    // Three opened tiles are buttons (played, opened-with-tries, live); locked tile is not
    expect(html.match(/<button/g)?.length).toBe(3)
  })
})
