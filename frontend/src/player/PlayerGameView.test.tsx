import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { i18n } from '../shared/i18n'
import type { GameSnapshot } from '../shared/types'
import '../types/registerAll'
import { PlayerGameView } from './PlayerGameView'
import { PlayerScoreboard } from './PlayerScoreboard'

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
            unlockCondition: null,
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
            unlockCondition: null,
          },
        ],
      },
    ],
    teams: [
      { id: 1, name: 'Alpha', score: 100 },
      { id: 2, name: 'Beta', score: 300 },
    ],
    currentTeamId: null,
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

  it('renders board tab with clickable opened tiles and non-clickable unopened tiles in BOARD phase', () => {
    const html = renderToStaticMarkup(
      <PlayerGameView
        snapshot={makeSnapshot({ phase: 'BOARD', playedCount: 1 })}
        connectionStatus="connected"
      />,
    )

    expect(html).toContain('Board')
    expect(html).toContain('Scores')
    expect(html).toContain('1/2')
    expect(html).toContain('History')
    expect(html).toContain('200 points (played)')
    // Unopened 100-point tile is not a button; opened 200-point tile is a button
    expect(html).not.toContain('>100</span></button>')
    expect(html).toContain('aria-label="200 points (played)"')
  })

  it('auto-focuses unified question detail in QUESTION_OPEN and LOCKED phases', () => {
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
    expect(html).toContain('← Board')
    expect(html).toContain('History')
    expect(html).toContain('Answers locked')
    expect(html).toContain('Which year?')
    expect(html).toContain('1969')
    expect(html).not.toContain('Correct')
  })

  it('auto-switches to final standings sorted by score in FINISHED phase', () => {
    const html = renderToStaticMarkup(
      <PlayerGameView
        snapshot={makeSnapshot({ phase: 'FINISHED', playedCount: 2 })}
        connectionStatus="connected"
      />,
    )

    expect(html).toContain('Final Standings')
    expect(html).toContain('Game finished!')
    expect(html.indexOf('Beta')).toBeLessThan(html.indexOf('Alpha'))
    expect(html).not.toContain('Current Turn')
  })

  it('shows Current Turn banner while running and Turn badge on scoreboard', () => {
    const boardHtml = renderToStaticMarkup(
      <PlayerGameView
        snapshot={makeSnapshot({
          phase: 'BOARD',
          currentTeamId: 1,
        })}
        connectionStatus="connected"
      />,
    )
    expect(boardHtml).toContain('Current Turn')
    expect(boardHtml).toContain('Alpha')

    const scoreboardHtml = renderToStaticMarkup(
      <PlayerScoreboard
        teams={[
          { id: 1, name: 'Alpha', score: 100, color: 'RED' },
          { id: 2, name: 'Beta', score: 300, color: 'BLUE' },
        ]}
        currentTeamId={1}
        phase="BOARD"
        mode="TEAMS"
      />,
    )
    expect(scoreboardHtml).toContain('>Turn<')
    expect(scoreboardHtml).toContain('bg-team-red')
    expect(scoreboardHtml).toContain('bg-team-blue')
    expect(scoreboardHtml.indexOf('Beta')).toBeLessThan(
      scoreboardHtml.indexOf('Alpha'),
    )
  })

  it('renders player game view and scoreboard in Italian', async () => {
    await i18n.changeLanguage('it')
    const html = renderToStaticMarkup(
      <PlayerGameView
        snapshot={makeSnapshot({
          phase: 'BOARD',
          currentTeamId: 1,
        })}
        connectionStatus="connected"
      />,
    )
    expect(html).toContain('Tabellone')
    expect(html).toContain('Punteggi')
    expect(html).toContain('Turno attuale')
  })

  afterEach(async () => {
    await i18n.changeLanguage('en')
  })
})
