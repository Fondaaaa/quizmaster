export function parsePositiveIntId(raw: string): number | null {
  const numericId = Number.parseInt(raw, 10)
  return Number.isInteger(numericId) && numericId > 0 ? numericId : null
}
