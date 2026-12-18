import type { McOption } from '../shared/types'

export function suggestNextOptionId(existing: McOption[]): string {
  const used = new Set(existing.map((opt) => opt.id.trim().toLowerCase()))
  for (let code = 97; code <= 122; code += 1) {
    const letter = String.fromCharCode(code)
    if (!used.has(letter)) {
      return letter
    }
  }
  let counter = existing.length + 1
  while (used.has(`opt${counter}`)) {
    counter += 1
  }
  return `opt${counter}`
}
