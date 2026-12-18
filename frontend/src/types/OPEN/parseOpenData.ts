export function parseOpenData(data: unknown): string[] | null {
  if (typeof data !== 'object' || data === null) {
    return null
  }
  const candidate = data as Record<string, unknown>
  if (!Array.isArray(candidate.answers)) {
    return null
  }
  return candidate.answers.filter(
    (item): item is string => typeof item === 'string',
  )
}
