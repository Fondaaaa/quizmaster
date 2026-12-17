import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ApiClientError,
  createQuiz,
  deleteQuiz,
  listQuizzes,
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
          type: 'MULTIPLE_CHOICE',
          settings: { defaultPoints: 1 },
          createdAt: '2026-12-17T15:00:00Z',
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
          type: 'OPEN',
          settings: { defaultPoints: 2 },
          createdAt: '2026-12-17T15:00:00Z',
          questions: [],
        },
        201,
      ),
    )

    const created = await createQuiz({
      name: 'History',
      description: 'World history',
      type: 'OPEN',
      settings: { defaultPoints: 2 },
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

    await expect(
      createQuiz({ name: '', type: 'MULTIPLE_CHOICE' }),
    ).rejects.toMatchObject({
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
})
