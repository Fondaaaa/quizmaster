import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BoardCategoryView } from '../shared/types'
import { PlayerMobileCategoryList } from './PlayerMobileCategoryList'
import { PlayerMobileCategoryQuestions } from './PlayerMobileCategoryQuestions'

const SAMPLE_CATEGORIES: BoardCategoryView[] = [
  {
    id: 1,
    name: 'History',
    description: 'World events',
    tiles: [
      {
        questionId: 101,
        position: 0,
        points: 100,
        opened: true,
        played: true,
        revealed: true,
        tries: 0,
        maxTries: null,
        locked: false,
        unlockCondition: null,
      },
      {
        questionId: 102,
        position: 1,
        points: 200,
        opened: true,
        played: false,
        revealed: false,
        tries: 1,
        maxTries: 3,
        locked: false,
        unlockCondition: null,
      },
      {
        questionId: 103,
        position: 2,
        points: 300,
        opened: false,
        played: false,
        revealed: false,
        tries: 0,
        maxTries: 3,
        locked: true,
        unlockCondition: { kind: 'TOTAL_SCORE', threshold: 500 },
      },
    ],
  },
  {
    id: 2,
    name: 'Science',
    description: null,
    tiles: [
      {
        questionId: 201,
        position: 0,
        points: 100,
        opened: true,
        played: false,
        revealed: false,
        tries: 0,
        maxTries: null,
        locked: false,
        unlockCondition: null,
      },
    ],
  },
]

describe('Player mobile category list and questions', () => {
  it('renders category list with progress counts and live badge', () => {
    const html = renderToStaticMarkup(
      <PlayerMobileCategoryList
        categories={SAMPLE_CATEGORIES}
        activeQuestionId={201}
        onSelectCategory={() => {}}
      />,
    )

    expect(html).toContain('History')
    expect(html).toContain('1/3')
    expect(html).toContain('Science')
    expect(html).toContain('0/1')
    expect(html).toContain('Live')
  })

  it('renders selected category questions with back button and tile states', () => {
    const html = renderToStaticMarkup(
      <PlayerMobileCategoryQuestions
        category={SAMPLE_CATEGORIES[0]}
        slotCount={3}
        pointScale={[100, 200, 300]}
        activeQuestionId={null}
        onBack={() => {}}
        onSelectOpenedTile={() => {}}
      />,
    )

    expect(html).toContain('← Categories')
    expect(html).toContain('History')
    expect(html).toContain('1/3 played')
    expect(html).toContain('100 points (played)')
    expect(html).toContain('1/3')
    expect(html).toContain('500 total pts')
  })
})
