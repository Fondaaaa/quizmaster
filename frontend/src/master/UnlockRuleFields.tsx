import { useTranslation } from 'react-i18next'
import type { UnlockConditionKind } from '../shared/types'
import { UNLOCK_CONDITION_KINDS, getUnlockKindOption } from './quizForm.util'

const INPUT_CLASSES =
  'rounded-base border border-border bg-surface px-2.5 py-2 text-text'

interface UnlockRuleFieldsProps {
  enabled: boolean
  fromPosition: string
  kind: UnlockConditionKind
  threshold: string
  onEnabledChange: (enabled: boolean) => void
  onFromPositionChange: (value: string) => void
  onKindChange: (kind: UnlockConditionKind) => void
  onThresholdChange: (value: string) => void
}

export function UnlockRuleFields({
  enabled,
  fromPosition,
  kind,
  threshold,
  onEnabledChange,
  onFromPositionChange,
  onKindChange,
  onThresholdChange,
}: UnlockRuleFieldsProps) {
  const { t } = useTranslation()
  const kindOption = getUnlockKindOption(kind, t)

  return (
    <div className="flex flex-col gap-2.5 rounded-base border border-border bg-surface-subtle/50 p-3.5">
      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-text">
        <input
          type="checkbox"
          className="h-4 w-4 accent-accent"
          checked={enabled}
          onChange={(e) => onEnabledChange(e.target.checked)}
        />
        {t('master.quizForm.unlock.enableCheckbox')}
      </label>

      {enabled ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <label
                className="text-xs font-semibold text-text"
                htmlFor="quiz-unlock-from"
              >
                {t('master.quizForm.unlock.fromPositionLabel')}
              </label>
              <input
                id="quiz-unlock-from"
                className={INPUT_CLASSES}
                type="number"
                min={1}
                step={1}
                value={fromPosition}
                onChange={(e) => onFromPositionChange(e.target.value)}
                placeholder={t('master.quizForm.unlock.fromPositionPlaceholder')}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                className="text-xs font-semibold text-text"
                htmlFor="quiz-unlock-kind"
              >
                {t('master.quizForm.unlock.conditionLabel')}
              </label>
              <select
                id="quiz-unlock-kind"
                className={INPUT_CLASSES}
                value={kind}
                onChange={(e) =>
                  onKindChange(e.target.value as UnlockConditionKind)
                }
              >
                {UNLOCK_CONDITION_KINDS.map((optKind) => (
                  <option key={optKind} value={optKind}>
                    {getUnlockKindOption(optKind, t).label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                className="text-xs font-semibold text-text"
                htmlFor="quiz-unlock-threshold"
              >
                {kindOption.thresholdLabel}
              </label>
              <input
                id="quiz-unlock-threshold"
                className={INPUT_CLASSES}
                type="number"
                min={1}
                step={1}
                value={threshold}
                onChange={(e) => onThresholdChange(e.target.value)}
                placeholder={kindOption.placeholder}
              />
            </div>
          </div>

          <p className="text-xs text-text-muted">{kindOption.helper}</p>
        </>
      ) : (
        <p className="text-xs text-text-muted">
          {t('master.quizForm.unlock.disabledHelp')}
        </p>
      )}
    </div>
  )
}
