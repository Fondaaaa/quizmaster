import type { TranslationSchema } from './en'

export const it: TranslationSchema = {
  common: {
    appName: 'Quizmaster',
    points_one: '{{count}} pt',
    points_other: '{{count}} pt',
    ptsUnit: 'pt',
    playerCount_one: '{{count}} giocatore',
    playerCount_other: '{{count}} giocatori',
    teamCount_one: '{{count}} squadra',
    teamCount_other: '{{count}} squadre',
    gameStatus: {
      LOBBY: 'Sala d’attesa',
      RUNNING: 'In corso',
      FINISHED: 'Terminata',
    },
    gameMode: {
      TEAMS: 'Squadre',
      SOLO: 'Singolo',
    },
    languageToggle: {
      groupLabel: 'Lingua',
      switchToEn: 'Passa alla lingua inglese',
      switchToIt: 'Passa alla lingua italiana',
    },
    themeToggle: {
      switchToLight: 'Passa al tema chiaro',
      switchToDark: 'Passa al tema scuro',
      light: 'Chiaro',
      dark: 'Scuro',
    },
  },
  layout: {
    masterBrand: 'Quizmaster · Master',
    quizzes: 'Quiz',
    games: 'Partite',
    playerView: 'Vista Giocatore',
    playerBadge: 'Giocatore',
  },
  phase: {
    LOBBY: 'Sala d’attesa',
    BOARD: 'Tabellone',
    QUESTION_OPEN: 'Domanda aperta',
    LOCKED: 'Bloccata',
    REVEAL: 'Risposta',
    FINISHED: 'Terminata',
  },
  connection: {
    connecting: 'Connessione',
    connected: 'Live',
    reconnecting: 'Riconnessione',
    disconnected: 'Disconnesso',
  },
  errors: {
    fileTooLarge: 'Il file è troppo grande (supera il limite di caricamento del server).',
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
    noCategories: 'Nessuna categoria.',
    layoutGroupLabel: 'Layout tabellone',
    columns: 'Colonne',
    rows: 'Righe',
    emptySlot: 'Casella vuota',
    live: 'In corso',
    open: 'Aperta',
    tries_one: '1 tentativo',
    tries_other: '{{count}} tentativi',
    tileAria: {
      lockedWithHint: '{{points}} punti (bloccata: {{hint}})',
      locked: '{{points}} punti (bloccata)',
      live: '{{points}} punti (in corso)',
      played: '{{points}} punti (giocata)',
      exhausted: '{{points}} punti (esaurita)',
    },
    unlockHint: {
      totalScore: '{{threshold}} pt totali',
      teamScore: '{{threshold}} pt squadra',
      positionsClearedOne: 'Completa 1',
      positionsClearedRange: 'Completa 1-{{threshold}}',
    },
  },
  player: {
    games: {
      title: 'Partite attive',
      refresh: 'Aggiorna',
      refreshing: 'Aggiornamento...',
      loading: 'Caricamento partite attive...',
      loadFailed: 'Impossibile caricare le partite attive: {{message}}',
      emptyPrefix: 'Nessuna partita attiva al momento. Attendi che l’host ne avvii una, poi tocca',
      watch: 'Guarda',
      backToGames: '← Partite',
      invalidGameId: 'ID partita non valido: {{gameId}}',
      loadingGame: 'Caricamento partita...',
      loadGameFailed: 'Impossibile caricare la partita: {{message}}',
    },
    scoreboard: {
      finalStandings: 'Classifica finale',
      playersHeading: 'Giocatori',
      teamsHeading: 'Squadre',
      scoreboardHeading: 'Classifica',
      noPlayersYet: 'Nessun giocatore ancora.',
      noTeamsYet: 'Nessuna squadra ancora.',
      turn: 'Turno',
    },
    liveBar: {
      livePrefix: 'In corso:',
      view: 'Apri →',
    },
  },
}
