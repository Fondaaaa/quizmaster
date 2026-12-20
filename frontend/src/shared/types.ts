export type QuestionKind = 'MULTIPLE_CHOICE' | 'OPEN'
export type MediaKind = 'IMAGE' | 'AUDIO' | 'VIDEO'
export type MediaRole = 'QUESTION' | 'ANSWER'

export type UnlockConditionKind =
  | 'TOTAL_SCORE'
  | 'TEAM_SCORE'
  | 'POSITIONS_CLEARED'

export interface UnlockRule {
  fromPosition: number
  kind: UnlockConditionKind
  threshold: number
}

export interface QuizSettings {
  pointScale: number[]
  maxTries?: number | null
  unlockRule?: UnlockRule | null
}

export interface McOption {
  id: string
  text: string
  correct: boolean
}

export interface MediaResponse {
  id: number
  position: number
  kind: MediaKind
  role: MediaRole
  url: string
}

export interface QuestionResponse {
  id: number
  position: number
  type: QuestionKind | null
  text: string
  explanation: string | null
  options: McOption[]
  points: number
  media: MediaResponse[]
}

export interface CategoryDetail {
  id: number
  position: number
  name: string
  description: string | null
  type: QuestionKind
  defaultPoints: number
  questions: QuestionResponse[]
}

export interface CategoryRequest {
  name: string
  description?: string | null
  type: QuestionKind
  defaultPoints?: number | null
}

export interface CategoryOrderRequest {
  categoryIds: number[]
}

export interface QuizSummary {
  id: number
  name: string
  description: string | null
  settings: QuizSettings
  createdAt: string
  categoryCount: number
  questionCount: number
}

export interface QuizDetail {
  id: number
  name: string
  description: string | null
  settings: QuizSettings
  createdAt: string
  categories: CategoryDetail[]
}

export interface QuizRequest {
  name: string
  description?: string | null
  settings?: QuizSettings | null
}

export interface QuestionRequest {
  text: string
  type?: QuestionKind | null
  explanation?: string | null
  options?: McOption[] | null
  points?: number | null
}

export interface OrderRequest {
  questionIds: number[]
}

export interface ApiError {
  error: string
  details: string[]
}

export type GameMode = 'TEAMS' | 'SOLO'
export type GameStatus = 'LOBBY' | 'RUNNING' | 'FINISHED'
export type GamePhase =
  | 'LOBBY'
  | 'BOARD'
  | 'QUESTION_OPEN'
  | 'LOCKED'
  | 'REVEAL'
  | 'FINISHED'
export type GameRole = 'player' | 'master'
export type TeamColor =
  | 'RED'
  | 'BLUE'
  | 'GREEN'
  | 'ORANGE'
  | 'PURPLE'
  | 'TEAL'
  | 'PINK'
  | 'SLATE'

export interface TeamState {
  id: number
  name: string
  score: number
  color?: TeamColor | null
}

export interface QuestionAttemptView {
  teamId: number
  correct: boolean
}

export interface GameSummary {
  id: number
  quizName: string
  status: GameStatus
  mode: GameMode
  teamCount: number
  createdAt: string
}

export interface QuestionMediaItem {
  id: number
  kind: MediaKind
  role: MediaRole
  url: string
}

export interface QuestionView<TData = unknown> {
  id: number
  type: QuestionKind
  text: string
  points: number
  media: QuestionMediaItem[]
  explanation: string | null
  data: TData
}

export interface UnlockConditionView {
  kind: UnlockConditionKind
  threshold: number
}

export interface BoardTileView {
  questionId: number
  position: number
  points: number
  opened: boolean
  played: boolean
  revealed: boolean
  tries: number
  maxTries: number | null
  locked: boolean
  unlockCondition: UnlockConditionView | null
  solvedByTeamId?: number | null
  attempts?: QuestionAttemptView[]
}

export interface PlayerQuestionDetail {
  questionId: number
  categoryName: string
  question: QuestionView
  tries: number
  maxTries: number | null
  revealed: boolean
  exhausted: boolean
  attempts?: QuestionAttemptView[]
}

export interface BoardCategoryView {
  id: number
  name: string
  description: string | null
  tiles: BoardTileView[]
}

export interface GameSnapshot {
  id: number
  quizName: string
  mode: GameMode
  phase: GamePhase
  currentQuestionId: number | null
  playedCount: number
  questionCount: number
  currentCategoryName: string | null
  pointScale: number[]
  board: BoardCategoryView[]
  teams: TeamState[]
  currentTeamId: number | null
  currentQuestion: QuestionView | null
  seq: number
}

export interface SelectQuestionRequest {
  questionId: number
}

export interface ReturnToBoardRequest {
  recordTry: boolean
}

export interface CreateGameRequest {
  quizId: number
  mode: GameMode
}

export interface TeamRequest {
  name: string
  color?: TeamColor | null
}

export interface UpdateTeamColorRequest {
  color: TeamColor
}

export interface TeamOrderRequest {
  teamIds: number[]
}

export interface SetTurnRequest {
  teamId: number
}

export interface ScoreAdjustmentRequest {
  teamId: number
  delta: number
  reason?: string | null
  questionId?: number | null
}
