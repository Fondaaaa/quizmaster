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
