import type { TranslationSchema } from './en'

export const it: TranslationSchema = {
  common: {
    appName: 'Quizmaster',
    languageToggle: {
      groupLabel: 'Lingua',
      switchToEn: 'Passa alla lingua inglese',
      switchToIt: 'Passa alla lingua italiana',
    },
  },
  layout: {
    masterBrand: 'Quizmaster · Master',
    quizzes: 'Quiz',
    games: 'Partite',
    playerView: 'Vista Giocatore',
    playerBadge: 'Giocatore',
  },
  board: {
    unlockHint: {
      totalScore: '{{threshold}} pt totali',
      teamScore: '{{threshold}} pt squadra',
      positionsClearedOne: 'Completa 1',
      positionsClearedRange: 'Completa 1-{{threshold}}',
    },
  },
}
