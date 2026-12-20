import type { TeamColor, TeamState } from './types'

export const TEAM_COLORS: readonly TeamColor[] = [
  'RED',
  'BLUE',
  'GREEN',
  'ORANGE',
  'PURPLE',
  'TEAL',
  'PINK',
  'SLATE',
] as const

export interface TeamColorClasses {
  dot: string
  bg: string
  border: string
  text: string
  ring: string
}

export const TEAM_COLOR_CLASSES: Record<TeamColor, TeamColorClasses> = {
  RED: {
    dot: 'bg-team-red',
    bg: 'bg-team-red-bg',
    border: 'border-team-red-border',
    text: 'text-team-red-text',
    ring: 'ring-team-red',
  },
  BLUE: {
    dot: 'bg-team-blue',
    bg: 'bg-team-blue-bg',
    border: 'border-team-blue-border',
    text: 'text-team-blue-text',
    ring: 'ring-team-blue',
  },
  GREEN: {
    dot: 'bg-team-green',
    bg: 'bg-team-green-bg',
    border: 'border-team-green-border',
    text: 'text-team-green-text',
    ring: 'ring-team-green',
  },
  ORANGE: {
    dot: 'bg-team-orange',
    bg: 'bg-team-orange-bg',
    border: 'border-team-orange-border',
    text: 'text-team-orange-text',
    ring: 'ring-team-orange',
  },
  PURPLE: {
    dot: 'bg-team-purple',
    bg: 'bg-team-purple-bg',
    border: 'border-team-purple-border',
    text: 'text-team-purple-text',
    ring: 'ring-team-purple',
  },
  TEAL: {
    dot: 'bg-team-teal',
    bg: 'bg-team-teal-bg',
    border: 'border-team-teal-border',
    text: 'text-team-teal-text',
    ring: 'ring-team-teal',
  },
  PINK: {
    dot: 'bg-team-pink',
    bg: 'bg-team-pink-bg',
    border: 'border-team-pink-border',
    text: 'text-team-pink-text',
    ring: 'ring-team-pink',
  },
  SLATE: {
    dot: 'bg-team-slate',
    bg: 'bg-team-slate-bg',
    border: 'border-team-slate-border',
    text: 'text-team-slate-text',
    ring: 'ring-team-slate',
  },
}

export function getTeamColorClasses(
  color: TeamColor | null | undefined,
): TeamColorClasses {
  return TEAM_COLOR_CLASSES[color ?? 'SLATE'] ?? TEAM_COLOR_CLASSES.SLATE
}

export function buildTeamMap(teams: TeamState[]): Map<number, TeamState> {
  return new Map(teams.map((team) => [team.id, team]))
}

export function pickNextUnusedColor(teams: TeamState[]): TeamColor {
  const used = new Set<TeamColor>()
  for (const team of teams) {
    if (team.color) {
      used.add(team.color)
    }
  }
  for (const color of TEAM_COLORS) {
    if (!used.has(color)) {
      return color
    }
  }
  return TEAM_COLORS[teams.length % TEAM_COLORS.length]
}
