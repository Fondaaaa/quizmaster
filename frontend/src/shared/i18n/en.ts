export const en = {
  common: {
    appName: 'Quizmaster',
    cancel: 'Cancel',
    close: 'Close',
    points_one: '{{count}} pt',
    points_other: '{{count}} pts',
    ptsUnit: 'pts',
    questionCount_one: '{{count}} question',
    questionCount_other: '{{count}} questions',
    playerCount_one: '{{count}} player',
    playerCount_other: '{{count}} players',
    teamCount_one: '{{count}} team',
    teamCount_other: '{{count}} teams',
    gameStatus: {
      LOBBY: 'Lobby',
      RUNNING: 'Live',
      FINISHED: 'Finished',
    },
    gameMode: {
      TEAMS: 'Teams',
      SOLO: 'Solo',
    },
    languageToggle: {
      groupLabel: 'Language',
      switchToEn: 'Switch language to English',
      switchToIt: 'Switch language to Italian',
    },
    themeToggle: {
      switchToLight: 'Switch to light mode',
      switchToDark: 'Switch to dark mode',
      light: 'Light',
      dark: 'Dark',
    },
  },
  layout: {
    masterBrand: 'Quizmaster · Master',
    quizzes: 'Quizzes',
    games: 'Games',
    playerView: 'Player View',
    playerBadge: 'Player',
  },
  phase: {
    LOBBY: 'Lobby',
    BOARD: 'Board',
    QUESTION_OPEN: 'Question Open',
    LOCKED: 'Locked',
    REVEAL: 'Show Answer',
    FINISHED: 'Finished',
  },
  connection: {
    connecting: 'Connecting',
    connected: 'Live',
    reconnecting: 'Reconnecting',
    disconnected: 'Disconnected',
  },
  errors: {
    fileTooLarge: 'File is too large (exceeds the server upload limit).',
  },
  media: {
    roleAlt: {
      QUESTION: 'Question media',
      ANSWER: 'Answer media',
    },
  },
  question: {
    unsupportedType: 'Unsupported question type:',
    multipleChoice: {
      correct: 'Correct',
    },
    open: {
      answer_one: 'Answer',
      answer_other: 'Accepted answers',
      noPresetAnswer: 'No preset answer (master judges).',
    },
  },
  board: {
    noCategories: 'No categories yet.',
    layoutGroupLabel: 'Board layout',
    columns: 'Columns',
    rows: 'Rows',
    emptySlot: 'Empty slot',
    live: 'Live',
    open: 'Open',
    tries_one: '1 try',
    tries_other: '{{count}} tries',
    tileAria: {
      lockedWithHint: '{{points}} points (locked: {{hint}})',
      locked: '{{points}} points (locked)',
      live: '{{points}} points (live)',
      played: '{{points}} points (played)',
      exhausted: '{{points}} points (exhausted)',
    },
    unlockHint: {
      totalScore: '{{threshold}} total pts',
      teamScore: '{{threshold}} team pts',
      positionsClearedOne: 'Clear 1',
      positionsClearedRange: 'Clear 1-{{threshold}}',
    },
  },
  player: {
    games: {
      title: 'Active Games',
      refresh: 'Refresh',
      refreshing: 'Refreshing...',
      loading: 'Loading active games...',
      loadFailed: 'Failed to load active games: {{message}}',
      emptyPrefix: 'No active games right now. Wait for the host to start one, then tap',
      watch: 'Watch',
      backToGames: '← Games',
      invalidGameId: 'Invalid game ID: {{gameId}}',
      loadingGame: 'Loading game...',
      loadGameFailed: 'Failed to load game: {{message}}',
    },
    scoreboard: {
      finalStandings: 'Final Standings',
      playersHeading: 'Players',
      teamsHeading: 'Teams',
      scoreboardHeading: 'Scoreboard',
      noPlayersYet: 'No players yet.',
      noTeamsYet: 'No teams yet.',
      turn: 'Turn',
    },
    liveBar: {
      livePrefix: 'Live:',
      view: 'View →',
    },
    gameView: {
      waitingForHost: 'Waiting for the host to start the game...',
      viewsTablistLabel: 'Game views',
      boardTab: 'Board',
      scoresTab: 'Scores',
      currentTurn: 'Current Turn',
      gameFinishedBanner: 'Game finished! Final standings are below.',
    },
    mobileBoard: {
      backToCategories: '← Categories',
      playedRatio: '{{played}}/{{total}} played',
    },
    questionDetail: {
      backToBoard: '← Board',
      answersLockedBanner: 'Answers locked. Waiting for the answer...',
      loadingQuestion: 'Loading question...',
      loadQuestionFailed: 'Failed to load question: {{message}}',
      unknownError: 'Unknown error',
      triesOfMax: '{{tries}} / {{maxTries}} tries',
    },
  },
  master: {
    common: {
      forbiddenTitle: 'Master access restricted.',
      forbiddenBody:
        'The master panel is only accessible from localhost on the host PC.',
    },
    games: {
      title: 'Active Games',
      loading: 'Loading games...',
      loadFailed: 'Failed to load games: {{message}}',
      newGame: 'New Game',
      startGameHeading: 'Start a Game',
      emptyPrefix: 'No active games right now. Click',
      emptySuffix: 'to launch one.',
      startedAt: 'Started {{time}}',
      open: 'Open',
      createForm: {
        noPlayableQuizzes:
          'Add at least one question to a quiz before starting a game.',
        quizLabel: 'Quiz',
        modeLabel: 'Mode',
        creating: 'Creating...',
        createGame: 'Create Game',
      },
    },
    gameControl: {
      backToGames: '← Back to Games',
      invalidGameId: 'Invalid game ID: {{gameId}}',
      loadingGame: 'Loading game...',
      loadGameFailed: 'Failed to load game: {{message}}',
      playedRatio: '{{played}} / {{total}} played',
      lobbyHint:
        'Game is in the lobby. Add teams below and click Start Game when ready.',
      finishedHint: 'Game finished. Final standings are shown below.',
    },
  },
} as const

export type DeepStringRecord<T> = {
  readonly [K in keyof T]: T[K] extends string
    ? string
    : DeepStringRecord<T[K]>
}

export type TranslationSchema = DeepStringRecord<typeof en>
