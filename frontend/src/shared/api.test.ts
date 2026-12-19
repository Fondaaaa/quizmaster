import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ApiClientError,
  addTeam,
  adjustScore,
  createCategory,
  createGame,
  createQuestion,
  createQuiz,
  deleteCategory,
  deleteQuiz,
  exportQuizUrl,
  finishGame,
  getMasterGame,
  getPlayerGame,
  getPlayerQuestion,
  importQuiz,
  listActiveGames,
  listQuizzes,
  lockGame,
  removeTeam,
  reorderCategories,
  reorderQuestions,
  reorderTeams,
  returnToBoard,
  revealGame,
  selectQuestion,
  setCurrentTurn,
  startGame,
  updateCategory,
  uploadMedia,
} from './api'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('shared api client', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('lists quizzes via relative URL', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse([
        {
          id: 1,
          name: 'Geography',
          description: null,
          settings: { pointScale: [] },
          createdAt: '2026-12-17T15:00:00Z',
          categoryCount: 1,
          questionCount: 3,
        },
      ]),
    )

    const result = await listQuizzes()
    expect(result).toHaveLength(1)
    expect(result[0]?.name).toBe('Geography')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/quizzes',
      expect.objectContaining({ headers: expect.any(Headers) }),
    )
  })

  it('sends JSON Content-Type when creating a quiz', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        {
          id: 2,
          name: 'History',
          description: 'World history',
          settings: { pointScale: [100, 200] },
          createdAt: '2026-12-17T15:00:00Z',
          categories: [],
        },
        201,
      ),
    )

    const created = await createQuiz({
      name: 'History',
      description: 'World history',
      settings: { pointScale: [100, 200] },
    })

    expect(created.id).toBe(2)
    const init = fetchMock.mock.calls[0]?.[1]
    expect(init?.method).toBe('POST')
    expect(new Headers(init?.headers).get('Content-Type')).toBe(
      'application/json',
    )
  })

  it('handles 204 No Content on delete', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 204 }),
    )

    await expect(deleteQuiz(1)).resolves.toBeUndefined()
  })

  it('uploads media with FormData and omits manual Content-Type', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        {
          id: 7,
          position: 0,
          kind: 'IMAGE',
          role: 'ANSWER',
          url: '/media/7',
        },
        201,
      ),
    )

    const file = new File(['png-bytes'], 'flag.png', { type: 'image/png' })
    const uploaded = await uploadMedia(10, file, 'ANSWER')

    expect(uploaded.url).toBe('/media/7')
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('/api/admin/questions/10/media')
    expect(init?.method).toBe('POST')
    expect(init?.body).toBeInstanceOf(FormData)
    expect(init?.body instanceof FormData ? init.body.get('role') : null).toBe(
      'ANSWER',
    )
    expect(new Headers(init?.headers).has('Content-Type')).toBe(false)
  })

  it('parses structured backend ApiError JSON (400 / 413)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        {
          error: 'validation_failed',
          details: ['name: must not be blank'],
        },
        400,
      ),
    )

    await expect(createQuiz({ name: '' })).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 400,
      error: 'validation_failed',
      details: ['name: must not be blank'],
    })
  })

  it('handles non-JSON 403 Forbidden responses cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Forbidden', {
        status: 403,
        statusText: 'Forbidden',
        headers: { 'Content-Type': 'text/plain' },
      }),
    )

    try {
      await listQuizzes()
      expect.unreachable('Expected listQuizzes to throw')
    } catch (err) {
      expect(err).toBeInstanceOf(ApiClientError)
      const apiErr = err as ApiClientError
      expect(apiErr.status).toBe(403)
      expect(apiErr.isForbidden).toBe(true)
      expect(apiErr.error).toBe('forbidden')
    }
  })

  it('calls category CRUD and category-scoped question endpoints', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation((_url, init) =>
        Promise.resolve(
          init?.method === 'DELETE'
            ? new Response(null, { status: 204 })
            : jsonResponse({}),
        ),
      )

    await createCategory(2, {
      name: 'Europe',
      type: 'MULTIPLE_CHOICE',
      defaultPoints: 100,
    })
    await updateCategory(5, {
      name: 'World',
      type: 'OPEN',
      defaultPoints: 200,
    })
    await reorderCategories(2, { categoryIds: [5, 6] })
    await createQuestion(5, { text: 'Capital?' })
    await reorderQuestions(5, { questionIds: [10, 11] })
    await deleteCategory(5)

    const calls = fetchMock.mock.calls.map(([url, init]) => ({
      url,
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    }))

    expect(calls).toEqual([
      {
        url: '/api/admin/quizzes/2/categories',
        method: 'POST',
        body: { name: 'Europe', type: 'MULTIPLE_CHOICE', defaultPoints: 100 },
      },
      {
        url: '/api/admin/categories/5',
        method: 'PUT',
        body: { name: 'World', type: 'OPEN', defaultPoints: 200 },
      },
      {
        url: '/api/admin/quizzes/2/categories/order',
        method: 'PUT',
        body: { categoryIds: [5, 6] },
      },
      {
        url: '/api/admin/categories/5/questions',
        method: 'POST',
        body: { text: 'Capital?' },
      },
      {
        url: '/api/admin/categories/5/order',
        method: 'PUT',
        body: { questionIds: [10, 11] },
      },
      { url: '/api/admin/categories/5', method: 'DELETE', body: undefined },
    ])
  })

  it('fetches public active games and player snapshot', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        jsonResponse([
          {
            id: 5,
            quizName: 'Pub Quiz',
            status: 'LOBBY',
            mode: 'TEAMS',
            teamCount: 2,
            createdAt: '2026-12-18T15:00:00Z',
          },
        ]),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          id: 5,
          quizName: 'Pub Quiz',
          mode: 'TEAMS',
          phase: 'LOBBY',
          currentQuestionId: null,
          playedCount: 0,
          questionCount: 4,
          currentCategoryName: null,
          pointScale: [],
          board: [],
          teams: [{ id: 1, name: 'Red', score: 0 }],
          currentTeamId: null,
          currentQuestion: null,
          seq: 2,
        }),
      )

    const games = await listActiveGames()
    expect(games).toHaveLength(1)
    expect(games[0]?.id).toBe(5)
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/games',
      expect.objectContaining({ headers: expect.any(Headers) }),
    )

    const snapshot = await getPlayerGame(5)
    expect(snapshot.phase).toBe('LOBBY')
    expect(snapshot.seq).toBe(2)
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/games/5',
      expect.objectContaining({ headers: expect.any(Headers) }),
    )
  })

  it('calls admin game lifecycle, team, and score endpoints', async () => {
    const sampleSnapshot = {
      id: 9,
      quizName: 'Science',
      mode: 'TEAMS',
      phase: 'LOBBY',
      currentQuestionId: null,
      playedCount: 0,
      questionCount: 3,
      currentCategoryName: null,
      pointScale: [],
      board: [],
      teams: [],
      currentTeamId: null,
      currentQuestion: null,
      seq: 1,
    }
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => Promise.resolve(jsonResponse(sampleSnapshot)))

    await createGame({ quizId: 3, mode: 'TEAMS' })
    await getMasterGame(9)
    await addTeam(9, { name: 'Alpha' })
    await removeTeam(9, 11)
    await reorderTeams(9, { teamIds: [12, 11] })
    await startGame(9)
    await setCurrentTurn(9, { teamId: 12 })
    await selectQuestion(9, { questionId: 42 })
    await lockGame(9)
    await revealGame(9)
    await adjustScore(9, { teamId: 11, delta: 2, reason: 'Correct' })
    await returnToBoard(9)
    await returnToBoard(9, { recordTry: true })
    await getPlayerQuestion(9, 42)
    await finishGame(9)

    const calls = fetchMock.mock.calls.map(([url, init]) => ({
      url,
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    }))

    expect(calls).toEqual([
      { url: '/api/admin/games', method: 'POST', body: { quizId: 3, mode: 'TEAMS' } },
      { url: '/api/admin/games/9', method: 'GET', body: undefined },
      { url: '/api/admin/games/9/teams', method: 'POST', body: { name: 'Alpha' } },
      { url: '/api/admin/games/9/teams/11', method: 'DELETE', body: undefined },
      {
        url: '/api/admin/games/9/teams/order',
        method: 'PUT',
        body: { teamIds: [12, 11] },
      },
      { url: '/api/admin/games/9/start', method: 'POST', body: undefined },
      {
        url: '/api/admin/games/9/turn',
        method: 'POST',
        body: { teamId: 12 },
      },
      { url: '/api/admin/games/9/select', method: 'POST', body: { questionId: 42 } },
      { url: '/api/admin/games/9/lock', method: 'POST', body: undefined },
      { url: '/api/admin/games/9/reveal', method: 'POST', body: undefined },
      {
        url: '/api/admin/games/9/score',
        method: 'POST',
        body: { teamId: 11, delta: 2, reason: 'Correct' },
      },
      { url: '/api/admin/games/9/board', method: 'POST', body: undefined },
      {
        url: '/api/admin/games/9/board',
        method: 'POST',
        body: { recordTry: true },
      },
      { url: '/api/games/9/questions/42', method: 'GET', body: undefined },
      { url: '/api/admin/games/9/finish', method: 'POST', body: undefined },
    ])
  })

  it('builds export URL and imports quiz ZIP as FormData', async () => {
    expect(exportQuizUrl(42)).toBe('/api/admin/quizzes/42/export')

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        {
          id: 7,
          name: 'Imported Quiz',
          description: null,
          settings: { pointScale: [] },
          createdAt: '2026-12-19T14:00:00Z',
          categories: [],
        },
        201,
      ),
    )

    const file = new File(['zip-bytes'], 'quiz.zip', {
      type: 'application/zip',
    })
    const imported = await importQuiz(file)

    expect(imported.id).toBe(7)
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('/api/admin/quizzes/import')
    expect(init?.method).toBe('POST')
    expect(init?.body).toBeInstanceOf(FormData)
    expect(new Headers(init?.headers).has('Content-Type')).toBe(false)
  })
})
