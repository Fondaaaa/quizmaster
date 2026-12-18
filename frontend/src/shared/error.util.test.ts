import { describe, expect, it } from 'vitest'
import { ApiClientError } from './api'
import {
  formatUploadError,
  getErrorDetails,
  isForbiddenError,
  isNotFoundError,
} from './error.util'

describe('error.util', () => {
  it('extracts details only for ApiClientError with non-empty details', () => {
    expect(getErrorDetails(null)).toBeUndefined()
    expect(getErrorDetails(new Error('boom'))).toBeUndefined()
    expect(getErrorDetails(new ApiClientError(400, 'Bad', []))).toBeUndefined()
    expect(
      getErrorDetails(new ApiClientError(400, 'Bad', ['name is required'])),
    ).toEqual(['name is required'])
  })

  it('detects forbidden and not-found API errors', () => {
    const forbidden = new ApiClientError(403, 'Forbidden')
    const notFound = new ApiClientError(404, 'Not found')
    const generic = new Error('network')

    expect(isForbiddenError(forbidden)).toBe(true)
    expect(isForbiddenError(notFound)).toBe(false)
    expect(isForbiddenError(generic)).toBe(false)

    expect(isNotFoundError(notFound)).toBe(true)
    expect(isNotFoundError(forbidden)).toBe(false)
    expect(isNotFoundError(generic)).toBe(false)
  })

  it('formats 413 upload errors with a friendly summary', () => {
    const tooLarge = new ApiClientError(413, 'Payload Too Large', ['Max 10MB'])
    expect(formatUploadError(tooLarge)).toEqual({
      summary: 'File is too large (exceeds the server upload limit).',
      details: ['Max 10MB'],
    })

    const badRequest = new ApiClientError(400, 'Unsupported type', ['No .exe'])
    expect(formatUploadError(badRequest)).toEqual({
      summary: 'Unsupported type: No .exe',
      details: ['No .exe'],
    })

    expect(formatUploadError(new Error('Network down'))).toEqual({
      summary: 'Network down',
      details: [],
    })
  })
})
