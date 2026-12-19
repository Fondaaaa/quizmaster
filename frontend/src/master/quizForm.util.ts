import type {
  QuizSettings,
  UnlockConditionKind,
  UnlockRule,
} from '../shared/types'

export interface QuizFormInitialValues {
  name: string
  description: string | null
  settings: QuizSettings
}

export type ShapePreset = 'freeform' | '1-5' | '100-500' | '100-1000' | 'custom'

export interface UnlockKindOption {
  value: UnlockConditionKind
  label: string
  thresholdLabel: string
  placeholder: string
  helper: string
}

export const UNLOCK_KIND_OPTIONS: readonly UnlockKindOption[] = [
  {
    value: 'TOTAL_SCORE',
    label: 'Total score (all teams combined)',
    thresholdLabel: 'Required total points',
    placeholder: 'e.g. 500',
    helper:
      'Unlocks once the combined score of all teams reaches this threshold.',
  },
  {
    value: 'TEAM_SCORE',
    label: 'Any team score',
    thresholdLabel: 'Required team points',
    placeholder: 'e.g. 300',
    helper: 'Unlocks once at least one team reaches this score.',
  },
  {
    value: 'POSITIONS_CLEARED',
    label: 'Questions cleared up to position',
    thresholdLabel: 'Cleared positions (1 to N)',
    placeholder: 'e.g. 2',
    helper:
      'Unlocks once every category has closed its questions from position 1 through N.',
  },
]

export function getUnlockKindOption(
  kind: UnlockConditionKind,
): UnlockKindOption {
  return (
    UNLOCK_KIND_OPTIONS.find((opt) => opt.value === kind) ??
    UNLOCK_KIND_OPTIONS[0]
  )
}

export const PRESET_SCALES: Record<Exclude<ShapePreset, 'custom'>, number[]> = {
  freeform: [],
  '1-5': [1, 2, 3, 4, 5],
  '100-500': [100, 200, 300, 400, 500],
  '100-1000': [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000],
}

export const DEFAULT_QUIZ_FORM_VALUES: QuizFormInitialValues = {
  name: '',
  description: '',
  settings: { pointScale: [], maxTries: null, unlockRule: null },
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

export type OptionalPositiveIntResult =
  | { valid: true; value: number | null }
  | { valid: false }

export function parseOptionalPositiveInt(
  input: string,
): OptionalPositiveIntResult {
  const trimmed = input.trim()
  if (trimmed === '') {
    return { valid: true, value: null }
  }
  if (!/^\d+$/.test(trimmed)) {
    return { valid: false }
  }
  const num = Number.parseInt(trimmed, 10)
  if (num < 1) {
    return { valid: false }
  }
  return { valid: true, value: num }
}

export type UnlockRuleParseResult =
  | { valid: true; value: UnlockRule | null }
  | { valid: false; error: string }

export function parseUnlockRuleInput(
  enabled: boolean,
  fromPositionInput: string,
  kind: UnlockConditionKind,
  thresholdInput: string,
): UnlockRuleParseResult {
  if (!enabled) {
    return { valid: true, value: null }
  }
  const fromPos = parseOptionalPositiveInt(fromPositionInput)
  if (!fromPos.valid || fromPos.value === null) {
    return {
      valid: false,
      error: 'Unlock "from position" must be a positive integer (1 or higher).',
    }
  }
  const threshold = parseOptionalPositiveInt(thresholdInput)
  if (!threshold.valid || threshold.value === null) {
    return {
      valid: false,
      error: 'Unlock threshold must be a positive integer (1 or higher).',
    }
  }
  return {
    valid: true,
    value: {
      fromPosition: fromPos.value,
      kind,
      threshold: threshold.value,
    },
  }
}

export function formatUnlockRuleSummary(rule: UnlockRule): string {
  switch (rule.kind) {
    case 'TOTAL_SCORE':
      return `Pos ${rule.fromPosition}+: total score ≥ ${rule.threshold}`
    case 'TEAM_SCORE':
      return `Pos ${rule.fromPosition}+: team score ≥ ${rule.threshold}`
    case 'POSITIONS_CLEARED':
      return rule.threshold === 1
        ? `Pos ${rule.fromPosition}+: pos 1 cleared`
        : `Pos ${rule.fromPosition}+: pos 1–${rule.threshold} cleared`
  }
}

export function quizFormKey(quizId: number, settings: QuizSettings): string {
  const rule = settings.unlockRule
  const ruleKey = rule
    ? `${rule.fromPosition}:${rule.kind}:${rule.threshold}`
    : 'none'
  return `${quizId}-${settings.pointScale.join(',')}-${settings.maxTries ?? 'inf'}-${ruleKey}`
}
