import type { UnlockConditionKind } from '../shared/types'
import { UNLOCK_KIND_OPTIONS, getUnlockKindOption } from './quizForm.util'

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
  const kindOption = getUnlockKindOption(kind)

  return (
    <div className="flex flex-col gap-2.5 rounded-base border border-border bg-surface-subtle/50 p-3.5">
      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-text">
        <input
          type="checkbox"
          className="h-4 w-4 accent-accent"
          checked={enabled}
          onChange={(e) => onEnabledChange(e.target.checked)}
        />
        Lock higher-position questions until unlocked
      </label>

      {enabled ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <label
                className="text-xs font-semibold text-text"
                htmlFor="quiz-unlock-from"
              >
                Lock from position (1-based)
              </label>
              <input
                id="quiz-unlock-from"
                className={INPUT_CLASSES}
                type="number"
                min={1}
                step={1}
                value={fromPosition}
                onChange={(e) => onFromPositionChange(e.target.value)}
                placeholder="e.g. 4"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                className="text-xs font-semibold text-text"
                htmlFor="quiz-unlock-kind"
              >
                Unlock condition
              </label>
              <select
                id="quiz-unlock-kind"
                className={INPUT_CLASSES}
                value={kind}
                onChange={(e) =>
                  onKindChange(e.target.value as UnlockConditionKind)
                }
              >
                {UNLOCK_KIND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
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
          Disabled: all questions on the board are available from the start.
        </p>
      )}
    </div>
  )
}
