import type { TranslationSchema } from './en'

export const it: TranslationSchema = {
  common: {
    appName: 'Quizmaster',
    points_one: '{{count}} pt',
    points_other: '{{count}} pt',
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
  media: {
    roleAlt: {
      QUESTION: 'Media della domanda',
      ANSWER: 'Media della risposta',
    },
  },
  question: {
    unsupportedType: 'Tipo di domanda non supportato:',
    multipleChoice: {
      correct: 'Corretta',
    },
    open: {
      answer_one: 'Risposta',
      answer_other: 'Risposte accettate',
      noPresetAnswer: 'Nessuna risposta predefinita (decide il master).',
    },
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
