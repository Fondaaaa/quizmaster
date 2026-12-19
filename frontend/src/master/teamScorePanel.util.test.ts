import { describe, expect, it } from 'vitest'
import type { TeamState } from '../shared/types'
import {
  getNextTeamId,
  orderMasterTeamsForPhase,
  orderTeamsForPhase,
  parseScoreDelta,
  shuffleIds,
} from './teamScorePanel.util'

describe('teamScorePanel.util', () => {
  it('parses non-zero integer deltas and rejects zero or invalid input', () => {
    expect(parseScoreDelta('5')).toBe(5)
    expect(parseScoreDelta(' -10 ')).toBe(-10)
    expect(parseScoreDelta('0')).toBeNull()
    expect(parseScoreDelta('')).toBeNull()
    expect(parseScoreDelta('1.5')).toBeNull()
    expect(parseScoreDelta('abc')).toBeNull()
  })

  it('preserves team order in LOBBY and sorts by score desc then id asc otherwise', () => {
    const teams: TeamState[] = [
      { id: 2, name: 'Beta', score: 10 },
      { id: 1, name: 'Alpha', score: 10 },
      { id: 3, name: 'Gamma', score: 25 },
    ]

    expect(orderTeamsForPhase(teams, 'LOBBY')).toBe(teams)
    expect(orderTeamsForPhase(teams, 'BOARD').map((t) => t.id)).toEqual([
      3, 1, 2,
    ])
    expect(orderTeamsForPhase(teams, 'FINISHED').map((t) => t.id)).toEqual([
      3, 1, 2,
    ])
  })

  it('keeps master teams in turn order until FINISHED', () => {
    const teams: TeamState[] = [
      { id: 2, name: 'Beta', score: 10 },
      { id: 1, name: 'Alpha', score: 10 },
      { id: 3, name: 'Gamma', score: 25 },
    ]

    expect(orderMasterTeamsForPhase(teams, 'LOBBY')).toBe(teams)
    expect(orderMasterTeamsForPhase(teams, 'BOARD')).toBe(teams)
    expect(orderMasterTeamsForPhase(teams, 'QUESTION_OPEN')).toBe(teams)
    expect(
      orderMasterTeamsForPhase(teams, 'FINISHED').map((t) => t.id),
    ).toEqual([3, 1, 2])
  })

  it('computes the next round-robin team id', () => {
    const teams: TeamState[] = [
      { id: 10, name: 'A', score: 0 },
      { id: 20, name: 'B', score: 0 },
      { id: 30, name: 'C', score: 0 },
    ]

    expect(getNextTeamId([], null)).toBeNull()
    expect(getNextTeamId(teams, null)).toBe(10)
    expect(getNextTeamId(teams, 10)).toBe(20)
    expect(getNextTeamId(teams, 20)).toBe(30)
    expect(getNextTeamId(teams, 30)).toBe(10)
  })

  it('shuffles ids without mutating the input array', () => {
    const original = [1, 2, 3, 4]
    const shuffled = shuffleIds(original, () => 0)
    expect(original).toEqual([1, 2, 3, 4])
    expect(shuffled).toHaveLength(4)
    expect([...shuffled].sort((a, b) => a - b)).toEqual([1, 2, 3, 4])
  })
})
