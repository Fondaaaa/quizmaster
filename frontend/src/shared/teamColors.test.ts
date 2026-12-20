import { describe, expect, it } from 'vitest'
import {
  TEAM_COLORS,
  TEAM_COLOR_CLASSES,
  buildTeamMap,
  getTeamColorClasses,
  pickNextUnusedColor,
} from './teamColors'
import type { TeamState } from './types'

describe('teamColors', () => {
  it('defines static classes for every team color', () => {
    for (const color of TEAM_COLORS) {
      const cls = TEAM_COLOR_CLASSES[color]
      expect(cls.dot).toContain('bg-team-')
      expect(cls.bg).toContain('bg-team-')
      expect(cls.border).toContain('border-team-')
      expect(cls.text).toContain('text-team-')
      expect(cls.ring).toContain('ring-team-')
    }
  })

  it('falls back to SLATE when color is missing', () => {
    expect(getTeamColorClasses(null)).toEqual(TEAM_COLOR_CLASSES.SLATE)
    expect(getTeamColorClasses(undefined)).toEqual(TEAM_COLOR_CLASSES.SLATE)
  })

  it('picks the first unused color and cycles once all are used', () => {
    expect(pickNextUnusedColor([])).toBe('RED')
    const twoTeams: TeamState[] = [
      { id: 1, name: 'A', score: 0, color: 'RED' },
      { id: 2, name: 'B', score: 0, color: 'GREEN' },
    ]
    expect(pickNextUnusedColor(twoTeams)).toBe('BLUE')

    const allUsed: TeamState[] = TEAM_COLORS.map((color, idx) => ({
      id: idx + 1,
      name: `T${idx + 1}`,
      score: 0,
      color,
    }))
    expect(pickNextUnusedColor(allUsed)).toBe('RED')
  })

  it('builds a lookup map by team id', () => {
    const teams: TeamState[] = [
      { id: 10, name: 'Alpha', score: 100, color: 'BLUE' },
      { id: 20, name: 'Beta', score: 200, color: 'PINK' },
    ]
    const map = buildTeamMap(teams)
    expect(map.get(10)?.name).toBe('Alpha')
    expect(map.get(20)?.color).toBe('PINK')
    expect(map.get(99)).toBeUndefined()
  })
})
