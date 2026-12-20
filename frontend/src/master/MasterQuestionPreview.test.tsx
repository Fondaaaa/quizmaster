import '../types/registerAll'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BoardTileView, QuestionView } from '../shared/types'
import { MasterQuestionPreview } from './MasterQuestionPreview'

function makeTile(overrides: Partial<BoardTileView> = {}): BoardTileView {
  return {
    questionId: 10,
    position: 0,
    points: 200,
    opened: false,
    played: false,
    revealed: false,
    tries: 0,
    maxTries: 2,
    locked: false,
    unlockCondition: null,
    ...overrides,
  }
}

const sampleQuestion: QuestionView = {
  id: 10,
  type: 'OPEN',
  text: 'Capital of Japan?',
  points: 200,
  media: [],
  explanation: 'Tokyo',
  data: {},
}

const noop = () => {}

describe('MasterQuestionPreview', () => {
  it('shows Back to Board, Reveal Question, and full master question view for playable tile', () => {
    const html = renderToStaticMarkup(
      <MasterQuestionPreview
        categoryName="Geography"
        tile={makeTile()}
        question={sampleQuestion}
        isLoading={false}
        error={null}
        isActivating={false}
        onBack={noop}
        onSetActive={noop}
      />,
    )
    expect(html).toContain('← Back to Board')
    expect(html).toContain('Reveal Question')
    expect(html).toContain('Geography')
    expect(html).toContain('Capital of Japan?')
    expect(html).toContain('Tokyo')
  })

  it('shows Reopen Question for an already-opened playable tile', () => {
    const html = renderToStaticMarkup(
      <MasterQuestionPreview
        categoryName="Geography"
        tile={makeTile({ opened: true, tries: 1 })}
        question={sampleQuestion}
        isLoading={false}
        error={null}
        isActivating={false}
        onBack={noop}
        onSetActive={noop}
      />,
    )
    expect(html).toContain('Reopen Question')
    expect(html).not.toContain('Reveal Question')
  })

  it('shows Reopening... or Revealing... while activating', () => {
    const unopenedHtml = renderToStaticMarkup(
      <MasterQuestionPreview
        categoryName="Geography"
        tile={makeTile({ opened: false })}
        question={sampleQuestion}
        isLoading={false}
        error={null}
        isActivating={true}
        onBack={noop}
        onSetActive={noop}
      />,
    )
    expect(unopenedHtml).toContain('Revealing...')

    const openedHtml = renderToStaticMarkup(
      <MasterQuestionPreview
        categoryName="Geography"
        tile={makeTile({ opened: true, tries: 1 })}
        question={sampleQuestion}
        isLoading={false}
        error={null}
        isActivating={true}
        onBack={noop}
        onSetActive={noop}
      />,
    )
    expect(openedHtml).toContain('Reopening...')
  })

  it('hides Reveal Question and shows lock hint for locked tile', () => {
    const html = renderToStaticMarkup(
      <MasterQuestionPreview
        categoryName="Geography"
        tile={makeTile({
          locked: true,
          unlockCondition: { kind: 'TOTAL_SCORE', threshold: 500 },
        })}
        question={sampleQuestion}
        isLoading={false}
        error={null}
        isActivating={false}
        onBack={noop}
        onSetActive={noop}
      />,
    )
    expect(html).toContain('← Back to Board')
    expect(html).toContain('500 total pts')
    expect(html).not.toContain('Reveal Question')
  })

  it('hides Reveal Question and shows Played badge for played tile', () => {
    const html = renderToStaticMarkup(
      <MasterQuestionPreview
        categoryName="Geography"
        tile={makeTile({ opened: true, played: true, revealed: true })}
        question={sampleQuestion}
        isLoading={false}
        error={null}
        isActivating={false}
        onBack={noop}
        onSetActive={noop}
      />,
    )
    expect(html).toContain('Played')
    expect(html).not.toContain('Reveal Question')
    expect(html).not.toContain('Reopen Question')
  })
})
