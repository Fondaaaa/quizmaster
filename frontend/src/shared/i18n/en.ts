export const en = {
  common: {
    appName: 'Quizmaster',
    languageToggle: {
      groupLabel: 'Language',
      switchToEn: 'Switch language to English',
      switchToIt: 'Switch language to Italian',
    },
  },
  layout: {
    masterBrand: 'Quizmaster · Master',
    quizzes: 'Quizzes',
    games: 'Games',
    playerView: 'Player View',
    playerBadge: 'Player',
  },
  board: {
    unlockHint: {
      totalScore: '{{threshold}} total pts',
      teamScore: '{{threshold}} team pts',
      positionsClearedOne: 'Clear 1',
      positionsClearedRange: 'Clear 1-{{threshold}}',
    },
  },
} as const

export type DeepStringRecord<T> = {
  readonly [K in keyof T]: T[K] extends string
    ? string
    : DeepStringRecord<T[K]>
}

export type TranslationSchema = DeepStringRecord<typeof en>
