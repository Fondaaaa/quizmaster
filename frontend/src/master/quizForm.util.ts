import type { QuizSettings } from '../shared/types'

export interface QuizFormInitialValues {
  name: string
  description: string | null
  settings: QuizSettings
}

export type ShapePreset = 'freeform' | '1-5' | '100-500' | '100-1000' | 'custom'

export const PRESET_SCALES: Record<Exclude<ShapePreset, 'custom'>, number[]> = {
  freeform: [],
  '1-5': [1, 2, 3, 4, 5],
  '100-500': [100, 200, 300, 400, 500],
  '100-1000': [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000],
}

export const DEFAULT_QUIZ_FORM_VALUES: QuizFormInitialValues = {
  name: '',
  description: '',
  settings: { pointScale: [], strictShape: false },
}

export function sameScale(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i])
}

export function detectPreset(scale: number[]): ShapePreset {
  for (const [key, presetScale] of Object.entries(PRESET_SCALES) as [
    Exclude<ShapePreset, 'custom'>,
    number[],
  ][]) {
    if (sameScale(scale, presetScale)) {
      return key
    }
  }
  return 'custom'
}

export function parseCustomScale(input: string): number[] | null {
  const parts = input
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
  if (parts.length === 0) {
    return null
  }
  const values: number[] = []
  for (const part of parts) {
    if (!/^\d+$/.test(part)) {
      return null
    }
    const num = Number.parseInt(part, 10)
    if (num < 1) {
      return null
    }
    values.push(num)
  }
  return values
}
