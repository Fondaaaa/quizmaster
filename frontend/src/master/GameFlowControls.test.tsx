import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { i18n } from '../shared/i18n'
import type { GameSnapshot } from '../shared/types'
import { GameFlowControls } from './GameFlowControls'
import { QuestionOutcomeBar } from './QuestionOutcomeBar'
import { TeamScorePanel } from './TeamScorePanel'

function makeSnapshot(overrides: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    id: 1,
    quizName: 'Trivia Night',
    mode: 'TEAMS',
    phase: 'QUESTION_OPEN',
    currentQuestionId: 10,
    playedCount: 0,
    questionCount: 2,
    currentCategoryName: 'History',
    pointScale: [100, 200],
    board: [
      {
        id: 1,
        name: 'History',
        description: null,
        tiles: [
          {
            questionId: 10,
            position: 0,
            points: 100,
            opened: true,
            played: false,
            revealed: false,
            tries: 1,
            maxTries: 3,
            locked: false,
            unlockCondition: null,
          },
        ],
      },
    ],
    teams: [],
    currentTeamId: null,
    currentQuestion: null,
    seq: 1,
    ...overrides,
  }
}

const noop = () => {}

describe('GameFlowControls', () => {
  it('shows Lock, Undo, and tries badge in QUESTION_OPEN', () => {
    const html = renderToStaticMarkup(
      <GameFlowControls
        snapshot={makeSnapshot({ phase: 'QUESTION_OPEN' })}
        isPending={false}
        error={null}
        onStart={noop}
        onLock={noop}
        onReturnToBoard={noop}
        onNextTurn={noop}
        onFinish={noop}
      />,
    )
    expect(html).toContain('Lock')
    expect(html).toContain('Undo')
    expect(html).toContain('Tries: 1/3')
    expect(html).not.toContain('Correct Answer')
    expect(html).not.toContain('Wrong Answer')
  })

  it('shows Undo in LOCKED', () => {
    const html = renderToStaticMarkup(
      <GameFlowControls
        snapshot={makeSnapshot({ phase: 'LOCKED' })}
        isPending={false}
        error={null}
        onStart={noop}
        onLock={noop}
        onReturnToBoard={noop}
        onNextTurn={noop}
        onFinish={noop}
      />,
    )
    expect(html).not.toContain('>Lock<')
    expect(html).toContain('Undo')
  })

  it('shows Next Question in REVEAL', () => {
    const html = renderToStaticMarkup(
      <GameFlowControls
        snapshot={makeSnapshot({ phase: 'REVEAL' })}
        isPending={false}
        error={null}
        onStart={noop}
        onLock={noop}
        onReturnToBoard={noop}
        onNextTurn={noop}
        onFinish={noop}
      />,
    )
    expect(html).toContain('Next Question')
    expect(html).not.toContain('Undo')
  })

  it('shows active turn badge and Next Turn button when multiple teams are playing', () => {
    const html = renderToStaticMarkup(
      <GameFlowControls
        snapshot={makeSnapshot({
          phase: 'BOARD',
          currentQuestionId: null,
          teams: [
            { id: 1, name: 'Alpha', score: 0 },
            { id: 2, name: 'Beta', score: 0 },
          ],
          currentTeamId: 1,
        })}
        isPending={false}
        error={null}
        onStart={noop}
        onLock={noop}
        onReturnToBoard={noop}
        onNextTurn={noop}
        onFinish={noop}
      />,
    )
    expect(html).toContain('Turn: Alpha')
    expect(html).toContain('Next Turn →')
    expect(html).toContain('Alpha&#x27;s turn')
  })
})

describe('QuestionOutcomeBar', () => {
  it('renders green Correct Answer and red Wrong Answer buttons', () => {
    const html = renderToStaticMarkup(
      <QuestionOutcomeBar disabled={false} onCorrect={noop} onWrong={noop} />,
    )
    expect(html).toContain('Correct Answer')
    expect(html).toContain('Wrong Answer')
    expect(html).toContain('bg-success')
    expect(html).toContain('bg-danger')
  })

  it('shows active team points award and next turn hint when provided', () => {
    const html = renderToStaticMarkup(
      <QuestionOutcomeBar
        disabled={false}
        activeTeamName="Alpha"
        questionPoints={200}
        hasMultipleTeams
        onCorrect={noop}
        onWrong={noop}
      />,
    )
    expect(html).toContain('Correct Answer (+200 → Alpha)')
    expect(html).toContain('Wrong Answer (Next Turn)')
  })
})

describe('TeamScorePanel', () => {
  it('shows Shuffle Order and reorder buttons in LOBBY', () => {
    const html = renderToStaticMarkup(
      <TeamScorePanel
        teams={[
          { id: 1, name: 'Alpha', score: 0, color: 'RED' },
          { id: 2, name: 'Beta', score: 0, color: 'BLUE' },
        ]}
        currentTeamId={null}
        phase="LOBBY"
        mode="TEAMS"
        currentQuestion={null}
        isPending={false}
        error={null}
        onAddTeam={noop}
        onUpdateTeamColor={noop}
        onRemoveTeam={noop}
        onReorderTeams={noop}
        onSetCurrentTurn={noop}
        onAdjustScore={noop}
      />,
    )
    expect(html).toContain('Shuffle Order')
    expect(html).toContain('Move Alpha up')
    expect(html).toContain('Move Beta down')
    expect(html).toContain('Change color for Alpha')
    expect(html).toContain('bg-team-red')
  })

  it('highlights active turn and shows Set Turn for other teams while RUNNING', () => {
    const html = renderToStaticMarkup(
      <TeamScorePanel
        teams={[
          { id: 1, name: 'Alpha', score: 100, color: 'RED' },
          { id: 2, name: 'Beta', score: 300, color: 'BLUE' },
        ]}
        currentTeamId={1}
        phase="BOARD"
        mode="TEAMS"
        currentQuestion={null}
        isPending={false}
        error={null}
        onAddTeam={noop}
        onUpdateTeamColor={noop}
        onRemoveTeam={noop}
        onReorderTeams={noop}
        onSetCurrentTurn={noop}
        onAdjustScore={noop}
      />,
    )
    expect(html).toContain('>Current<')
    expect(html).toContain('Set Current')
    expect(html).not.toContain('Shuffle Order')
  })

  it('renders master flow, outcome, and team controls in Italian', async () => {
    await i18n.changeLanguage('it')
    const flowHtml = renderToStaticMarkup(
      <GameFlowControls
        snapshot={makeSnapshot({ phase: 'QUESTION_OPEN' })}
        isPending={false}
        error={null}
        onStart={noop}
        onLock={noop}
        onReturnToBoard={noop}
        onNextTurn={noop}
        onFinish={noop}
      />,
    )
    expect(flowHtml).toContain('Blocca')
    expect(flowHtml).toContain('Annulla')
    expect(flowHtml).toContain('Tentativi: 1/3')

    const outcomeHtml = renderToStaticMarkup(
      <QuestionOutcomeBar
        disabled={false}
        activeTeamName="Alpha"
        questionPoints={100}
        hasMultipleTeams={true}
        onCorrect={noop}
        onWrong={noop}
      />,
    )
    expect(outcomeHtml).toContain('Risposta corretta (+100 → Alpha)')
    expect(outcomeHtml).toContain('Risposta errata (prossimo turno)')
  })

  afterEach(async () => {
    await i18n.changeLanguage('en')
  })
})
