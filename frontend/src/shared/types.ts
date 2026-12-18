export type QuestionKind = 'MULTIPLE_CHOICE' | 'OPEN'
export type MediaKind = 'IMAGE' | 'AUDIO' | 'VIDEO'
export type MediaRole = 'QUESTION' | 'ANSWER'

export interface QuizSettings {
  defaultPoints: number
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

export interface QuizSummary {
  id: number
  name: string
  description: string | null
  type: QuestionKind
  settings: QuizSettings
  createdAt: string
  questionCount: number
}

export interface QuizDetail {
  id: number
  name: string
  description: string | null
  type: QuestionKind
  settings: QuizSettings
  createdAt: string
  questions: QuestionResponse[]
}

export interface QuizRequest {
  name: string
  description?: string | null
  type: QuestionKind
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
  | 'QUESTION_OPEN'
  | 'LOCKED'
  | 'REVEAL'
  | 'FINISHED'
export type GameRole = 'player' | 'master'

export interface TeamState {
  id: number
  name: string
  score: number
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

export interface GameSnapshot {
  id: number
  quizName: string
  mode: GameMode
  phase: GamePhase
  questionIndex: number | null
  questionCount: number
  teams: TeamState[]
  currentQuestion: QuestionView | null
  seq: number
}

export interface CreateGameRequest {
  quizId: number
  mode: GameMode
}

export interface TeamRequest {
  name: string
}

export interface ScoreAdjustmentRequest {
  teamId: number
  delta: number
  reason?: string | null
  questionId?: number | null
}
