import type { TFunction } from 'i18next'
import { ApiClientError } from './api'
import { i18n } from './i18n'

export interface FormattedError {
  summary: string
  details: string[]
}

export function getErrorDetails(error: Error | null): string[] | undefined {
  if (error instanceof ApiClientError && error.details.length > 0) {
    return error.details
  }
  return undefined
}

export function isForbiddenError(error: unknown): boolean {
  return error instanceof ApiClientError && error.isForbidden
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof ApiClientError && error.status === 404
}

export function formatUploadError(
  error: Error,
  t: TFunction = i18n.t,
): FormattedError {
  if (error instanceof ApiClientError) {
    if (error.status === 413) {
      return {
        summary: t('errors.fileTooLarge'),
        details: error.details,
      }
    }
    return {
      summary: error.message,
      details: error.details,
    }
  }
  return { summary: error.message, details: [] }
}
