import type {
  ApiError,
  CategoryDetail,
  CategoryOrderRequest,
  CategoryRequest,
  CreateGameRequest,
  GameSnapshot,
  GameSummary,
  MediaResponse,
  MediaRole,
  OrderRequest,
  PlayerQuestionDetail,
  QuestionRequest,
  QuestionResponse,
  QuestionView,
  QuizDetail,
  QuizRequest,
  QuizSummary,
  ReturnToBoardRequest,
  ScoreAdjustmentRequest,
  SelectQuestionRequest,
  SetTurnRequest,
  TeamOrderRequest,
  TeamRequest,
  UpdateTeamColorRequest,
} from './types'

export class ApiClientError extends Error {
  readonly status: number
  readonly error: string
  readonly details: string[]

  constructor(status: number, error: string, details: string[] = []) {
    const message = details.length > 0 ? `${error}: ${details.join('; ')}` : error
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.error = error
    this.details = details
  }

  get isForbidden(): boolean {
    return this.status === 403
  }
}

function isApiErrorBody(value: unknown): value is ApiError {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.error === 'string' &&
    Array.isArray(candidate.details) &&
    candidate.details.every((item) => typeof item === 'string')
  )
}

async function parseError(response: Response): Promise<ApiClientError> {
  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    try {
      const body: unknown = await response.json()
      if (isApiErrorBody(body)) {
        return new ApiClientError(response.status, body.error, body.details)
      }
    } catch {
      // Fall through to status-based error
    }
  }

  const fallbackError =
    response.status === 403
      ? 'forbidden'
      : response.statusText.trim() || `http_${response.status}`
  return new ApiClientError(response.status, fallbackError)
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  const isFormData =
    typeof FormData !== 'undefined' && init?.body instanceof FormData

  if (!isFormData && init?.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(path, { ...init, headers })

  if (!response.ok) {
    throw await parseError(response)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export function listQuizzes(): Promise<QuizSummary[]> {
  return request<QuizSummary[]>('/api/admin/quizzes')
}

export function createQuiz(body: QuizRequest): Promise<QuizDetail> {
  return request<QuizDetail>('/api/admin/quizzes', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function getQuiz(id: number): Promise<QuizDetail> {
  return request<QuizDetail>(`/api/admin/quizzes/${id}`)
}

export function updateQuiz(id: number, body: QuizRequest): Promise<QuizDetail> {
  return request<QuizDetail>(`/api/admin/quizzes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function deleteQuiz(id: number): Promise<void> {
  return request<void>(`/api/admin/quizzes/${id}`, {
    method: 'DELETE',
  })
}

export function exportQuizUrl(id: number): string {
  return `/api/admin/quizzes/${id}/export`
}

export function importQuiz(file: File): Promise<QuizDetail> {
  const formData = new FormData()
  formData.append('file', file)
  return request<QuizDetail>('/api/admin/quizzes/import', {
    method: 'POST',
    body: formData,
  })
}

export function createCategory(
  quizId: number,
  body: CategoryRequest,
): Promise<CategoryDetail> {
  return request<CategoryDetail>(`/api/admin/quizzes/${quizId}/categories`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function updateCategory(
  id: number,
  body: CategoryRequest,
): Promise<CategoryDetail> {
  return request<CategoryDetail>(`/api/admin/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function deleteCategory(id: number): Promise<void> {
  return request<void>(`/api/admin/categories/${id}`, {
    method: 'DELETE',
  })
}

export function reorderCategories(
  quizId: number,
  body: CategoryOrderRequest,
): Promise<QuizDetail> {
  return request<QuizDetail>(`/api/admin/quizzes/${quizId}/categories/order`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function createQuestion(
  categoryId: number,
  body: QuestionRequest,
): Promise<QuestionResponse> {
  return request<QuestionResponse>(
    `/api/admin/categories/${categoryId}/questions`,
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
  )
}

export function updateQuestion(
  id: number,
  body: QuestionRequest,
): Promise<QuestionResponse> {
  return request<QuestionResponse>(`/api/admin/questions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function deleteQuestion(id: number): Promise<void> {
  return request<void>(`/api/admin/questions/${id}`, {
    method: 'DELETE',
  })
}

export function reorderQuestions(
  categoryId: number,
  body: OrderRequest,
): Promise<CategoryDetail> {
  return request<CategoryDetail>(`/api/admin/categories/${categoryId}/order`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function uploadMedia(
  questionId: number,
  file: File,
  role?: MediaRole,
): Promise<MediaResponse> {
  const form = new FormData()
  form.append('file', file)
  if (role !== undefined) {
    form.append('role', role)
  }

  return request<MediaResponse>(`/api/admin/questions/${questionId}/media`, {
    method: 'POST',
    body: form,
  })
}

export function deleteMedia(id: number): Promise<void> {
  return request<void>(`/api/admin/media/${id}`, {
    method: 'DELETE',
  })
}

export function listActiveGames(): Promise<GameSummary[]> {
  return request<GameSummary[]>('/api/games')
}

export function getPlayerGame(gameId: number): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/games/${gameId}`)
}

export function getPlayerQuestion(
  gameId: number,
  questionId: number,
): Promise<PlayerQuestionDetail> {
  return request<PlayerQuestionDetail>(
    `/api/games/${gameId}/questions/${questionId}`,
  )
}

export function createGame(body: CreateGameRequest): Promise<GameSnapshot> {
  return request<GameSnapshot>('/api/admin/games', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function getMasterGame(gameId: number): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}`)
}

export function getMasterGameQuestions(
  gameId: number,
): Promise<QuestionView[]> {
  return request<QuestionView[]>(`/api/admin/games/${gameId}/questions`)
}

export function addTeam(
  gameId: number,
  body: TeamRequest,
): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}/teams`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function updateTeamColor(
  gameId: number,
  teamId: number,
  body: UpdateTeamColorRequest,
): Promise<GameSnapshot> {
  return request<GameSnapshot>(
    `/api/admin/games/${gameId}/teams/${teamId}/color`,
    {
      method: 'PUT',
      body: JSON.stringify(body),
    },
  )
}

export function removeTeam(
  gameId: number,
  teamId: number,
): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}/teams/${teamId}`, {
    method: 'DELETE',
  })
}

export function reorderTeams(
  gameId: number,
  body: TeamOrderRequest,
): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}/teams/order`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function setCurrentTurn(
  gameId: number,
  body: SetTurnRequest,
): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}/turn`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function startGame(gameId: number): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}/start`, {
    method: 'POST',
  })
}

export function selectQuestion(
  gameId: number,
  body: SelectQuestionRequest,
): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}/select`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function lockGame(gameId: number): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}/lock`, {
    method: 'POST',
  })
}

export function revealGame(gameId: number): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}/reveal`, {
    method: 'POST',
  })
}

export function returnToBoard(
  gameId: number,
  body?: ReturnToBoardRequest,
): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}/board`, {
    method: 'POST',
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })
}

export function adjustScore(
  gameId: number,
  body: ScoreAdjustmentRequest,
): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}/score`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function finishGame(gameId: number): Promise<GameSnapshot> {
  return request<GameSnapshot>(`/api/admin/games/${gameId}/finish`, {
    method: 'POST',
  })
}
