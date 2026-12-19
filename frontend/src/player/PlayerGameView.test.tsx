import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { GameSnapshot } from '../shared/types'
import '../types/registerAll'
import { PlayerGameView } from './PlayerGamePage'

function makeSnapshot(overrides: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    id: 1,
    quizName: 'Pub Quiz',
    mode: 'TEAMS',
    phase: 'LOBBY',
    currentQuestionId: null,
    playedCount: 0,
    questionCount: 2,
    currentCategoryName: null,
    pointScale: [100, 200],
    board: [
      {
        id: 10,
        name: 'History',
        description: null,
        tiles: [
          {
            questionId: 101,
            position: 0,
            points: 100,
            opened: false,
            played: false,
            revealed: false,
            tries: 0,
            maxTries: null,
            locked: false,
            unlockHint: null,
          },
          {
            questionId: 102,
            position: 1,
            points: 200,
            opened: true,
            played: true,
            revealed: true,
            tries: 0,
            maxTries: null,
            locked: false,
            unlockHint: null,
          },
        ],
      },
    ],
    teams: [
      { id: 1, name: 'Alpha', score: 100 },
      { id: 2, name: 'Beta', score: 300 },
    ],
    currentQuestion: null,
    seq: 1,
    ...overrides,
  }
}

describe('PlayerGameView', () => {
  it('renders lobby waiting state and team list in creation order', () => {
    const html = renderToStaticMarkup(
      <PlayerGameView
        snapshot={makeSnapshot({ phase: 'LOBBY' })}
        connectionStatus="connected"
      />,
    )

    expect(html).toContain('Pub Quiz')
    expect(html).toContain('Live')
    expect(html).toContain('Waiting for the host to start the game')
    expect(html.indexOf('Alpha')).toBeLessThan(html.indexOf('Beta'))
  })

  it('renders read-only board in BOARD phase without interactive tile buttons', () => {
    const html = renderToStaticMarkup(
      <PlayerGameView
        snapshot={makeSnapshot({ phase: 'BOARD', playedCount: 1 })}
        connectionStatus="connected"
      />,
    )

    expect(html).toContain('History')
    expect(html).toContain('1 / 2 played')
    expect(html).toContain('200 points (played)')
    expect(html).not.toContain('>100</button>')
    expect(html.indexOf('Beta')).toBeLessThan(html.indexOf('Alpha'))
  })

  it('renders question via QuestionViewHost in QUESTION_OPEN and LOCKED phases', () => {
    const html = renderToStaticMarkup(
      <PlayerGameView
        snapshot={makeSnapshot({
          phase: 'LOCKED',
          currentCategoryName: 'History',
          currentQuestionId: 101,
          currentQuestion: {
            id: 101,
            type: 'MULTIPLE_CHOICE',
            text: 'Which year?',
            points: 100,
            media: [],
            explanation: null,
            data: {
              options: [
                { id: 'a', text: '1969' },
                { id: 'b', text: '1970' },
              ],
            },
          },
        })}
        connectionStatus="reconnecting"
      />,
    )

    expect(html).toContain('Reconnecting')
    expect(html).toContain('Answers locked')
    expect(html).toContain('Which year?')
    expect(html).toContain('1969')
    expect(html).not.toContain('Correct')
  })

  it('renders final standings sorted by score in FINISHED phase', () => {
    const html = renderToStaticMarkup(
      <PlayerGameView
        snapshot={makeSnapshot({ phase: 'FINISHED', playedCount: 2 })}
        connectionStatus="connected"
      />,
    )

    expect(html).toContain('Final Standings')
    expect(html).toContain('Game finished!')
    expect(html.indexOf('Beta')).toBeLessThan(html.indexOf('Alpha'))
  })
})
