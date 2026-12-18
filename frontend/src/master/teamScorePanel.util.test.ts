import { describe, expect, it } from 'vitest'
import type { TeamState } from '../shared/types'
import { orderTeamsForPhase, parseScoreDelta } from './teamScorePanel.util'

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
})
