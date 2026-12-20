import type { TFunction } from 'i18next'
import { i18n } from '../shared/i18n'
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

export const UNLOCK_CONDITION_KINDS: readonly UnlockConditionKind[] = [
  'TOTAL_SCORE',
  'TEAM_SCORE',
  'POSITIONS_CLEARED',
]

export function getUnlockKindOption(
  kind: UnlockConditionKind,
  t: TFunction = i18n.t,
): UnlockKindOption {
  return {
    value: kind,
    label: t(`master.quizForm.unlock.kinds.${kind}.label`),
    thresholdLabel: t(`master.quizForm.unlock.kinds.${kind}.thresholdLabel`),
    placeholder: t(`master.quizForm.unlock.kinds.${kind}.placeholder`),
    helper: t(`master.quizForm.unlock.kinds.${kind}.helper`),
  }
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
  t: TFunction = i18n.t,
): UnlockRuleParseResult {
  if (!enabled) {
    return { valid: true, value: null }
  }
  const fromPos = parseOptionalPositiveInt(fromPositionInput)
  if (!fromPos.valid || fromPos.value === null) {
    return {
      valid: false,
      error: t('master.quizForm.validation.unlockFromPosition'),
    }
  }
  const threshold = parseOptionalPositiveInt(thresholdInput)
  if (!threshold.valid || threshold.value === null) {
    return {
      valid: false,
      error: t('master.quizForm.validation.unlockThreshold'),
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

export function formatUnlockRuleSummary(
  rule: UnlockRule,
  t: TFunction = i18n.t,
): string {
  switch (rule.kind) {
    case 'TOTAL_SCORE':
      return t('master.quizForm.unlock.summary.totalScore', {
        from: rule.fromPosition,
        threshold: rule.threshold,
      })
    case 'TEAM_SCORE':
      return t('master.quizForm.unlock.summary.teamScore', {
        from: rule.fromPosition,
        threshold: rule.threshold,
      })
    case 'POSITIONS_CLEARED':
      return rule.threshold === 1
        ? t('master.quizForm.unlock.summary.positionsClearedOne', {
            from: rule.fromPosition,
          })
        : t('master.quizForm.unlock.summary.positionsClearedRange', {
            from: rule.fromPosition,
            threshold: rule.threshold,
          })
  }
}

export function quizFormKey(quizId: number, settings: QuizSettings): string {
  const rule = settings.unlockRule
  const ruleKey = rule
    ? `${rule.fromPosition}:${rule.kind}:${rule.threshold}`
    : 'none'
  return `${quizId}-${settings.pointScale.join(',')}-${settings.maxTries ?? 'inf'}-${ruleKey}`
}
