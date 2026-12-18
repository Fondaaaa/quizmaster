export interface McViewOption {
  id: string
  text: string
  correct?: boolean
}

function isMcViewOption(value: unknown): value is McViewOption {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.text === 'string' &&
    (candidate.correct === undefined || typeof candidate.correct === 'boolean')
  )
}

export function parseMultipleChoiceData(data: unknown): McViewOption[] {
  if (typeof data !== 'object' || data === null) {
    return []
  }
  const candidate = data as Record<string, unknown>
  if (!Array.isArray(candidate.options)) {
    return []
  }
  return candidate.options.filter(isMcViewOption)
}
