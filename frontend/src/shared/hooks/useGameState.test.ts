import { describe, expect, it } from 'vitest'
import type { GameSnapshot } from '../types'
import { gameQueryKey, mergeGameSnapshot } from './useGameState'

function makeSnapshot(
  seq: number,
  phase: GameSnapshot['phase'] = 'LOBBY',
): GameSnapshot {
  return {
    id: 4,
    quizName: 'Trivia',
    mode: 'TEAMS',
    phase,
    currentQuestionId: phase === 'LOBBY' || phase === 'BOARD' ? null : 10,
    playedCount: phase === 'LOBBY' || phase === 'BOARD' ? 0 : 1,
    questionCount: 2,
    currentCategoryName: phase === 'LOBBY' || phase === 'BOARD' ? null : 'General',
    pointScale: [],
    board: [],
    teams: [],
    currentTeamId: null,
    currentQuestion: null,
    seq,
  }
}

describe('useGameState helpers', () => {
  it('separates query keys by role and game id', () => {
    expect(gameQueryKey(4, 'player')).toEqual(['game', 'player', 4])
    expect(gameQueryKey(4, 'master')).toEqual(['game', 'master', 4])
    expect(gameQueryKey(4, 'player')).not.toEqual(gameQueryKey(4, 'master'))
  })

  it('sets incoming snapshot when current is undefined', () => {
    const incoming = makeSnapshot(1)
    expect(mergeGameSnapshot(undefined, incoming)).toBe(incoming)
  })

  it('replaces current snapshot when incoming seq is newer', () => {
    const current = makeSnapshot(2, 'QUESTION_OPEN')
    const incoming = makeSnapshot(3, 'REVEAL')
    expect(mergeGameSnapshot(current, incoming)).toBe(incoming)
  })

  it('ignores stale or duplicate snapshots', () => {
    const current = makeSnapshot(5, 'REVEAL')
    const duplicate = makeSnapshot(5, 'REVEAL')
    const stale = makeSnapshot(4, 'QUESTION_OPEN')

    expect(mergeGameSnapshot(current, duplicate)).toBe(current)
    expect(mergeGameSnapshot(current, stale)).toBe(current)
  })
})
